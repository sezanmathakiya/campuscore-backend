import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router=Router();
router.use(authenticate);
const uuid=z.uuid();
const markInput=z.object({student_id:uuid,marks:z.number().int().min(0),absent:z.boolean().default(false)}).strict();
const validMark=(v:{marks:number;absent:boolean})=>!v.absent||v.marks===0;
const instant=z.iso.datetime({offset:true});
const create=z.object({class_id:uuid,title:z.string().trim().min(1).max(200),kind:z.enum(["internal","semester"]),starts_at:instant,ends_at:instant,max_marks:z.number().int().min(1).max(1000),pass_marks:z.number().int().min(1)}).strict().refine(v=>v.pass_marks<=v.max_marks&&Date.parse(v.ends_at)>Date.parse(v.starts_at));
router.post("/",requireAdmin,async(req,res)=>{
 const v=create.parse(req.body);
 const result=await prisma.$transaction(async tx=>{
  const cls=await tx.classes.findFirst({where:{id:v.class_id,college_id:res.locals.collegeId}});
  if(!cls)return {status:404,message:"Class not found"};
  const classes=await tx.classes.findMany({where:{college_id:cls.college_id,OR:[{id:cls.id},{faculty_id:cls.faculty_id},...(cls.division_id?[{division_id:cls.division_id}]:[])]},select:{id:true}});
  const starts_at=new Date(v.starts_at),ends_at=new Date(v.ends_at);
  if(await tx.exams.findFirst({where:{class_id:{in:classes.map(c=>c.id)},starts_at:{lt:ends_at},ends_at:{gt:starts_at}}}))return {status:409,message:"Exam timing conflict"};
  return {status:201,item:await tx.exams.create({data:{...v,starts_at,ends_at}})};
 },{isolationLevel:"Serializable"});
 res.status(result.status).json({success:result.status===201,...result});
});
router.get("/",async(_req,res)=>{
 const role=res.locals.role;
 const classes=await prisma.classes.findMany({where:{college_id:res.locals.collegeId,...(role==="faculty"?{faculty_id:res.locals.userId}:role==="student"?{enrollments:{some:{student_id:res.locals.userId}}}:{})},select:{id:true}});
 const items=await prisma.exams.findMany({where:{class_id:{in:classes.map(c=>c.id)}},orderBy:{starts_at:"desc"},take:500});res.json({success:true,items});
});
router.put("/:id/marks",async(req,res)=>{
 if(!["admin","faculty"].includes(res.locals.role))return res.status(403).json({success:false,message:"Marks entry denied"});
 const id=uuid.parse(req.params.id);const v=markInput.refine(validMark).parse(req.body);
 const result=await prisma.$transaction(async tx=>{
  const exam=await tx.exams.findUnique({where:{id}});
  if(!exam||!await tx.classes.findFirst({where:{id:exam.class_id,college_id:res.locals.collegeId,...(res.locals.role==="faculty"?{faculty_id:res.locals.userId}:{})}}))return {status:404,message:"Exam not found"};
  if(exam.published_at)return {status:409,message:"Published results are locked"};
  if(v.marks>exam.max_marks)return {status:400,message:"Marks exceed maximum"};
  if(!await tx.enrollments.findFirst({where:{class_id:exam.class_id,student_id:v.student_id}}))return {status:404,message:"Enrollment not found"};
  const item=await tx.exam_marks.upsert({where:{exam_id_student_id:{exam_id:id,student_id:v.student_id}},create:{exam_id:id,class_id:exam.class_id,...v},update:{marks:v.marks,absent:v.absent}});return {status:200,item};
 },{isolationLevel:"Serializable"});res.status(result.status).json({success:result.status===200,...result});
});
router.post("/:id/publish",requireAdmin,async(req,res)=>{
 const id=uuid.parse(req.params.id);
 const result=await prisma.$transaction(async tx=>{
  const exam=await tx.exams.findUnique({where:{id}});
  if(!exam||!await tx.classes.findFirst({where:{id:exam.class_id,college_id:res.locals.collegeId}}))return {status:404,message:"Exam not found"};
  if(exam.published_at)return {status:409,message:"Already published"};
  if(exam.ends_at>new Date())return {status:409,message:"Exam has not ended"};
  const total=await tx.enrollments.count({where:{class_id:exam.class_id}});
  if(!total||await tx.exam_marks.count({where:{exam_id:id}})!==total)return {status:409,message:"Marks incomplete"};
  return {status:200,item:await tx.exams.update({where:{id},data:{published_at:new Date()}})};
 },{isolationLevel:"Serializable"});res.status(result.status).json({success:result.status===200,...result});
});
router.get("/:id/results",async(req,res)=>{
 const id=uuid.parse(req.params.id);const role=res.locals.role;
 const exam=await prisma.exams.findUnique({where:{id}});
 if(!exam||!await prisma.classes.findFirst({where:{id:exam.class_id,college_id:res.locals.collegeId,...(role==="faculty"?{faculty_id:res.locals.userId}:role==="student"?{enrollments:{some:{student_id:res.locals.userId}}}:{})}})||(role==="student"&&!exam.published_at))return res.status(404).json({success:false,message:"Results not found"});
 const rows=await prisma.exam_marks.findMany({where:{exam_id:id,...(role==="student"?{student_id:res.locals.userId}:{})}});
 res.json({success:true,exam,items:rows.map(r=>({...r,percentage:100*r.marks/exam.max_marks,result:r.absent?"absent":r.marks>=exam.pass_marks?"pass":"fail"}))});
});
router.patch("/:id/correction",requireAdmin,async(req,res)=>{
 const id=uuid.parse(req.params.id);
 const v=markInput.extend({reason:z.string().trim().min(5).max(1000)}).refine(validMark).parse(req.body);
 const result=await prisma.$transaction(async tx=>{
  const exam=await tx.exams.findUnique({where:{id}});
  if(!exam||!await tx.classes.findFirst({where:{id:exam.class_id,college_id:res.locals.collegeId}}))return {status:404,message:"Exam not found"};
  if(!exam.published_at)return {status:409,message:"Result not published"};
  if(v.marks>exam.max_marks)return {status:400,message:"Marks exceed maximum"};
  const where={exam_id_student_id:{exam_id:id,student_id:v.student_id}};
  const old=await tx.exam_marks.findUnique({where});
  if(!old)return {status:404,message:"Marks not found"};
  if(old.marks===v.marks&&old.absent===v.absent)return {status:409,message:"No change"};
  const item=await tx.exam_marks.update({where,data:{marks:v.marks,absent:v.absent}});
  await tx.exam_mark_corrections.create({data:{exam_id:id,student_id:v.student_id,actor_id:res.locals.userId,old_marks:old.marks,new_marks:v.marks,old_absent:old.absent,new_absent:v.absent,reason:v.reason}});
  return {status:200,item};
 },{isolationLevel:"Serializable"});res.status(result.status).json({success:result.status===200,...result});
});
router.get("/:id/corrections",requireAdmin,async(req,res)=>{
 const id=uuid.parse(req.params.id);
 const q=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)}).strict().parse(req.query);
 const exam=await prisma.exams.findUnique({where:{id}});
 if(!exam||!await prisma.classes.findFirst({where:{id:exam.class_id,college_id:res.locals.collegeId}}))return res.status(404).json({success:false,message:"Exam not found"});
 const items=await prisma.exam_mark_corrections.findMany({where:{exam_id:id},orderBy:[{created_at:"desc"},{id:"desc"}],skip:(q.page-1)*q.limit,take:q.limit});res.json({success:true,items});
});
router.get("/marksheet/:studentId",async(req,res)=>{
 const student_id=uuid.parse(req.params.studentId);
 const q=z.object({semester_id:uuid,kind:z.enum(["internal","semester"])}).strict().parse(req.query);
 if(res.locals.role==="faculty")return res.status(403).json({success:false,message:"Marksheet access denied"});
 if(res.locals.role==="student"&&student_id!==res.locals.userId)return res.status(404).json({success:false,message:"Marksheet not found"});
 const college_id=res.locals.collegeId;
 const semester=await prisma.semesters.findFirst({where:{id:q.semester_id,college_id}});
 const student=await prisma.student_profiles.findFirst({where:{user_id:student_id,college_id}});
 if(!semester||!student)return res.status(404).json({success:false,message:"Marksheet not found"});
 const subjects=await prisma.academic_subjects.findMany({where:{college_id,semester_id:semester.id}});
 const classes=await prisma.classes.findMany({where:{college_id,academic_subject_id:{in:subjects.map(s=>s.id)},enrollments:{some:{student_id}}}});
 const exams=await prisma.exams.findMany({where:{class_id:{in:classes.map(c=>c.id)},kind:q.kind,published_at:{not:null}},orderBy:[{starts_at:"asc"},{id:"asc"}]});
 const marks=await prisma.exam_marks.findMany({where:{student_id,exam_id:{in:exams.map(e=>e.id)}}});
 const items=exams.flatMap(e=>{const m=marks.find(r=>r.exam_id===e.id);const c=classes.find(r=>r.id===e.class_id);return m?[{exam_id:e.id,title:e.title,subject:c?.subject,subject_id:c?.academic_subject_id,marks:m.marks,max_marks:e.max_marks,pass_marks:e.pass_marks,absent:m.absent,result:m.absent?"absent":m.marks>=e.pass_marks?"pass":"fail"}]:[];});
 const total_marks=items.reduce((n,r)=>n+r.marks,0),max_marks=items.reduce((n,r)=>n+r.max_marks,0);
 const complete=subjects.length>0&&subjects.every(s=>items.some(r=>r.subject_id===s.id))&&items.length===exams.length;
 res.json({success:true,student_id,semester_id:semester.id,kind:q.kind,items,total_marks,max_marks,percentage:max_marks?100*total_marks/max_marks:null,result:!complete?"incomplete":items.every(r=>r.result==="pass")?"pass":"fail"});
});
export default router;
