import { Router } from "express";
import type { Response } from "express";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate);
const uuid = z.uuid();
const title = z.string().trim().min(1).max(200);
function fail(res:Response,status:number,message:string){res.status(status).json({success:false,message});}
async function access(res:Response,id:string,write=false){
 const role=res.locals.role;
 if(write && role!=="faculty" && role!=="admin")return false;
 return !!await prisma.classes.findFirst({where:{id,college_id:res.locals.collegeId,...(role==="faculty"?{faculty_id:res.locals.userId}:role==="student"?{enrollments:{some:{student_id:res.locals.userId}}}:{})}});
}
router.post("/",async(req,res)=>{
 const v=z.object({class_id:uuid,title,description:z.string().max(10000),due_at:z.iso.datetime({offset:true}),max_marks:z.number().int().min(1).max(1000)}).strict().parse(req.body);
 if(!await access(res,v.class_id,true))return fail(res,403,"Class access denied");
 if(Date.parse(v.due_at)<=Date.now())return fail(res,400,"Deadline must be in future");
 const item=await prisma.assignments.create({data:{...v,due_at:new Date(v.due_at)}});res.status(201).json({success:true,item});
});
router.get("/class/:id",async(req,res)=>{
 const class_id=uuid.parse(req.params.id);if(!await access(res,class_id))return fail(res,404,"Class not found");
 const items=await prisma.assignments.findMany({where:{class_id},orderBy:{due_at:"asc"},take:200});res.json({success:true,items});
});
router.patch("/:id/lifecycle",async(req,res)=>{
 if(!["admin","faculty"].includes(res.locals.role))return fail(res,403,"Assignment management denied");
 const id=uuid.parse(req.params.id);
 const {action}=z.object({action:z.enum(["archive","restore","delete"])}).strict().parse(req.body);
 const college_id=res.locals.collegeId as string;
 const actor_id=res.locals.userId as string;
 const result=await prisma.$transaction(async tx=>{
  const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM campuscore.assignments WHERE id=${id}::uuid FOR UPDATE`;
  if(!rows.length)return 404;
  const a=await tx.assignments.findUniqueOrThrow({where:{id}});
  const c=await tx.classes.findFirst({where:{id:a.class_id,college_id,...(res.locals.role==="faculty"?{faculty_id:actor_id}:{})}});
  if(!c)return 404;
  if(action==="archive"?a.archived_at!==null:a.archived_at===null)return 409;
  if(action==="delete"){
   if(await tx.submissions.count({where:{assignment_id:id}}))return 409;
   await tx.assignments.delete({where:{id}});
  }else{
   if(action==="restore")await tx.$executeRaw`SELECT campuscore.assert_class_open(${a.class_id}::uuid)`;
   await tx.assignments.update({where:{id},data:{archived_at:action==="archive"?new Date():null}});
  }
  await tx.account_audit.create({data:{actor_id,target_id:id,college_id,action:`assignment.${action}`}});
  return 204;
 });
 if(result!==204)return fail(res,result,result===404?"Assignment not found":"Invalid lifecycle state or linked submissions");
 res.sendStatus(204);
});
router.patch("/:id/edit",async(req,res)=>{
 if(!["admin","faculty"].includes(res.locals.role))return fail(res,403,"Assignment management denied");
 const id=uuid.parse(req.params.id);
 const v=z.object({title:title.optional(),description:z.string().max(10000).optional(),due_at:z.iso.datetime({offset:true}).optional(),max_marks:z.number().int().min(1).max(1000).optional()}).strict().refine(x=>Object.keys(x).length>0).parse(req.body);
 if(v.due_at && Date.parse(v.due_at)<=Date.now())return fail(res,400,"Deadline must be in future");
 const college_id=res.locals.collegeId as string,actor_id=res.locals.userId as string;
 const result=await prisma.$transaction(async tx=>{
  const rows=await tx.$queryRaw<{id:string}[]>`SELECT id FROM campuscore.assignments WHERE id=${id}::uuid FOR UPDATE`;
  if(!rows.length)return 404;
  const a=await tx.assignments.findUniqueOrThrow({where:{id}});
  if(!await tx.classes.findFirst({where:{id:a.class_id,college_id,...(res.locals.role==="faculty"?{faculty_id:actor_id}:{})}}))return 404;
  if(a.archived_at)return 409;
  await tx.$executeRaw`SELECT campuscore.assert_class_open(${a.class_id}::uuid)`;
  if((v.due_at!==undefined||v.max_marks!==undefined)&&await tx.submissions.count({where:{assignment_id:id}}))return 409;
  const {due_at,...rest}=v;
  await tx.assignments.update({where:{id},data:{...rest,...(due_at?{due_at:new Date(due_at)}:{})}});
  await tx.account_audit.create({data:{actor_id,target_id:id,college_id,action:"assignment.edit"}});return 204;
 });
 if(result!==204)return fail(res,result,"Assignment unavailable or protected");res.sendStatus(204);
});
router.delete("/materials/:id",async(req,res)=>{
 if(!["admin","faculty"].includes(res.locals.role))return fail(res,403,"Material management denied");
 const id=uuid.parse(req.params.id),college_id=res.locals.collegeId as string,actor_id=res.locals.userId as string;
 const result=await prisma.$transaction(async tx=>{
  const m=await tx.study_materials.findUnique({where:{id}});
  if(!m||!await tx.classes.findFirst({where:{id:m.class_id,college_id,...(res.locals.role==="faculty"?{faculty_id:actor_id}:{})}})||(res.locals.role==="faculty"&&m.owner_id!==actor_id))return 404;
  await tx.study_materials.delete({where:{id}});
  await tx.account_audit.create({data:{actor_id,target_id:id,college_id,action:"material.delete"}});return 204;
 },{isolationLevel:"Serializable"});
 if(result!==204)return fail(res,result,"Material not found");res.sendStatus(204);
});
router.post("/:id/submissions",async(req,res)=>{
 if(res.locals.role!=="student")return fail(res,403,"Students only");
 const id=uuid.parse(req.params.id);const v=z.object({answer:z.string().trim().max(20000).optional(),file_id:uuid.optional()}).strict().refine(v=>!!v.answer||!!v.file_id,{message:"Answer or file required"}).parse(req.body);
 const a=await prisma.assignments.findUnique({where:{id}});if(!a||!await access(res,a.class_id))return fail(res,404,"Assignment not found");
 if(a.archived_at)return fail(res,409,"Assignment archived");
 const student_id=res.locals.userId as string;
 if(v.file_id&&!await prisma.study_files.findFirst({where:{id:v.file_id,owner_id:student_id}}))return fail(res,404,"Owned file not found");
 const item=await prisma.submissions.create({data:{assignment_id:id,class_id:a.class_id,student_id,answer:v.answer??"",file_id:v.file_id}});
 res.status(201).json({success:true,item:{...item,late:item.submitted_at>a.due_at}});
});
router.get("/:id/submissions",async(req,res)=>{
 const id=uuid.parse(req.params.id);const a=await prisma.assignments.findUnique({where:{id}});if(!a||!await access(res,a.class_id))return fail(res,404,"Assignment not found");
 const items=await prisma.submissions.findMany({where:{assignment_id:id,...(res.locals.role==="student"?{student_id:res.locals.userId}:{})},take:500});res.json({success:true,items:items.map(s=>({...s,late:s.submitted_at>a.due_at}))});
});
router.get("/submissions/:id/download",async(req,res)=>{
 const id=uuid.parse(req.params.id);const s=await prisma.submissions.findUnique({where:{id}});
 if(!s||!s.file_id||!await access(res,s.class_id)||(res.locals.role==="student"&&s.student_id!==res.locals.userId))return fail(res,404,"Submission file not found");
 const f=await prisma.study_files.findFirstOrThrow({where:{id:s.file_id,owner_id:s.student_id}});
 const parts=f.public_id.split("/");if(parts.length!==2||parts[0]!==s.student_id||!/^[-a-f0-9]{36}\.(pdf|pptx|docx|txt|jpg|png)$/.test(parts[1]??"")||f.url!==`supabase://campuscore-files/${f.public_id}`)return fail(res,409,"Invalid storage path");
 const storage=createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from("campuscore-files");
 const result=await storage.createSignedUrl(f.public_id,300,{download:f.original_name});if(result.error)throw new Error("Download failed");res.set("Cache-Control","no-store").json({success:true,url:result.data.signedUrl,expiresIn:300});
});
router.patch("/submissions/:id/grade",async(req,res)=>{
 const id=uuid.parse(req.params.id);const v=z.object({marks:z.number().int().min(0),feedback:z.string().max(5000)}).strict().parse(req.body);
 const s=await prisma.submissions.findUnique({where:{id}});if(!s||!await access(res,s.class_id,true))return fail(res,403,"Grading access denied");
 const a=await prisma.assignments.findUniqueOrThrow({where:{id:s.assignment_id}});if(v.marks>a.max_marks)return fail(res,400,"Marks exceed maximum");
 const item=await prisma.submissions.update({where:{id},data:v});res.json({success:true,item});
});
router.post("/materials",async(req,res)=>{
 const v=z.object({class_id:uuid,title,file_id:uuid}).strict().parse(req.body);if(!await access(res,v.class_id,true))return fail(res,403,"Class access denied");
 const owner_id=res.locals.userId as string;const f=await prisma.study_files.findFirst({where:{id:v.file_id,owner_id}});if(!f)return fail(res,404,"Owned file not found");
 const item=await prisma.study_materials.create({data:{...v,owner_id}});res.status(201).json({success:true,item});
});
router.get("/materials/class/:id",async(req,res)=>{
 const class_id=uuid.parse(req.params.id);if(!await access(res,class_id))return fail(res,404,"Class not found");
 const items=await prisma.study_materials.findMany({where:{class_id},take:200});res.json({success:true,items});
});
router.get("/materials/:id/download",async(req,res)=>{
 const id=uuid.parse(req.params.id);const m=await prisma.study_materials.findUnique({where:{id}});if(!m||!await access(res,m.class_id))return fail(res,404,"Material not found");
 const f=await prisma.study_files.findFirstOrThrow({where:{id:m.file_id,owner_id:m.owner_id}});
 const parts=f.public_id.split("/");if(parts.length!==2||parts[0]!==m.owner_id||!/^[-a-f0-9]{36}\.(pdf|pptx|docx|txt|jpg|png)$/.test(parts[1]??"")||f.url!==`supabase://campuscore-files/${f.public_id}`)return fail(res,409,"Invalid storage path");
 const storage=createClient(process.env.SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false,autoRefreshToken:false}}).storage.from("campuscore-files");
 const result=await storage.createSignedUrl(f.public_id,300,{download:f.original_name});if(result.error)throw new Error("Download failed");res.set("Cache-Control","no-store").json({success:true,url:result.data.signedUrl,expiresIn:300});
});
export default router;
