import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router=Router();
router.use(authenticate);
router.post("/notices",requireAdmin,async(req,res)=>{
 const college_id:string=res.locals.collegeId;
 const v=z.object({title:z.string().trim().min(1).max(200),body:z.string().trim().min(1).max(5000),role:z.enum(["student","faculty","admin"]).optional(),division_id:z.uuid().optional(),department_id:z.uuid().optional()}).strict().refine(x=>!(x.division_id&&x.department_id)&&(!x.division_id||!x.role||x.role==="student")&&(!x.department_id||x.role!=="admin")).parse(req.body);
 const count=await prisma.$transaction(async tx=>{
  let ids:string[]|undefined;
  if(v.division_id){const d=await tx.divisions.findFirst({where:{id:v.division_id,college_id}});if(!d)return null;ids=(await tx.student_profiles.findMany({where:{college_id,division_id:d.id},select:{user_id:true}})).map(x=>x.user_id);}
  if(v.department_id){const d=await tx.departments.findFirst({where:{id:v.department_id,college_id}});if(!d)return null;const courses=await tx.courses.findMany({where:{college_id,department_id:d.id},select:{id:true}});const semesters=await tx.semesters.findMany({where:{college_id,course_id:{in:courses.map(x=>x.id)}},select:{id:true}});const divisions=await tx.divisions.findMany({where:{college_id,semester_id:{in:semesters.map(x=>x.id)}},select:{id:true}});const students=await tx.student_profiles.findMany({where:{college_id,division_id:{in:divisions.map(x=>x.id)}},select:{user_id:true}});const faculty=await tx.faculty_profiles.findMany({where:{college_id,department_id:d.id},select:{user_id:true}});ids=[...students,...faculty].map(x=>x.user_id);}
  const members=await tx.memberships.findMany({where:{college_id,users:{active:true},...(v.role?{role:v.role}:{}),...(ids?{user_id:{in:ids}}:{})},select:{college_id:true,user_id:true,role:true}});
  return (await tx.notifications.createMany({data:members.map(m=>({...m,title:v.title,body:v.body,kind:"notice"}))})).count;
 });
 if(count===null)return res.status(404).json({success:false,message:"Audience not found"});
 res.status(201).json({success:true,count});
});
router.get("/",async(req,res)=>{
 const q=z.object({unread:z.enum(["true","false"]).optional(),page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)}).strict().parse(req.query);
 const scope={college_id:res.locals.collegeId,user_id:res.locals.userId,role:res.locals.role};
 const where={...scope,...(q.unread==="true"?{read_at:null}:q.unread==="false"?{read_at:{not:null}}:{})};
 const [items,total,unread]=await prisma.$transaction([prisma.notifications.findMany({where,orderBy:[{created_at:"desc"},{id:"desc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.notifications.count({where}),prisma.notifications.count({where:{...scope,read_at:null}})]);
 res.set("Cache-Control","no-store").json({success:true,items,unread,pagination:{page:q.page,limit:q.limit,total}});
});
router.patch("/:id/read",async(req,res)=>{
 const id=z.uuid().parse(req.params.id);const where={id,college_id:res.locals.collegeId,user_id:res.locals.userId,role:res.locals.role};
 const result=await prisma.notifications.updateMany({where:{...where,read_at:null},data:{read_at:new Date()}});
 if(!result.count&&!await prisma.notifications.findFirst({where}))return res.status(404).json({success:false,message:"Notification not found"});
 res.status(204).end();
});
export default router;
