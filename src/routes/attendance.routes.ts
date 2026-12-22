import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate);
const uuid = z.uuid();
const threshold = z.coerce.number().min(0).max(100);
const query = z.object({class_id:uuid.optional(),month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),threshold:threshold.default(75)}).strict();
router.post("/lectures/:id", async(req,res,next)=>{try {
 const lecture_id=uuid.parse(req.params.id);
 const records=z.object({records:z.array(z.object({student_id:uuid,present:z.boolean()}).strict()).min(1).max(500)}).strict().parse(req.body).records;
 if(!["admin","faculty"].includes(res.locals.role)){res.status(403).json({success:false,message:"Staff required"});return;}
 if(new Set(records.map(r=>r.student_id)).size!==records.length){res.status(400).json({success:false,message:"Duplicate students"});return;}
 const result=await prisma.$transaction(async tx=>{
  const lecture=await tx.lectures.findFirst({where:{id:lecture_id,classes:{college_id:res.locals.collegeId,...(res.locals.role==="faculty"?{faculty_id:res.locals.userId}:{})}}});
  if(!lecture)return 404;
  if(lecture.ends_at>new Date())return 400;
  const enrolled=await tx.enrollments.count({where:{class_id:lecture.class_id,student_id:{in:records.map(r=>r.student_id)}}});
  if(enrolled!==records.length)return 400;
  await tx.attendance.createMany({data:records.map(r=>({...r,lecture_id,class_id:lecture.class_id}))});
  return 201;
 },{isolationLevel:"Serializable"});
 res.status(result).json({success:result===201,message:result===201?"Attendance recorded":result===404?"Lecture not found":"Invalid roster or unfinished lecture"});
}catch(e){next(e);}});
router.get("/report",async(req,res,next)=>{try{
 const q=query.parse(req.query);
 const role=res.locals.role as string;
 if(!["admin","faculty","student"].includes(role)){res.status(403).end();return;}
 const start=q.month?new Date(q.month+"-01T00:00:00+05:30"):undefined;
 const end=q.month?new Date(Date.UTC(Number(q.month.slice(0,4)),Number(q.month.slice(5,7)),1)-19800000):undefined;
 const rows=await prisma.attendance.groupBy({by:["student_id","class_id","present"],where:{...(q.class_id?{class_id:q.class_id}:{}),...(role==="student"?{student_id:res.locals.userId}:{}),lectures:{classes:{college_id:res.locals.collegeId,...(role==="faculty"?{faculty_id:res.locals.userId}:{})},...(start&&end?{starts_at:{gte:start,lt:end}}:{})}},_count:{_all:true}});
 const byClass=new Map<string,{student_id:string,class_id:string,present:number,total:number}>();
 const overall=new Map<string,{student_id:string,present:number,total:number}>();
 for(const r of rows){const key=r.student_id+":"+r.class_id;const a=byClass.get(key)??{student_id:r.student_id,class_id:r.class_id,present:0,total:0};const b=overall.get(r.student_id)??{student_id:r.student_id,present:0,total:0};for(const v of [a,b]){v.total+=r._count._all;if(r.present)v.present+=r._count._all;}byClass.set(key,a);overall.set(r.student_id,b);}
 const summarize=<T extends {present:number,total:number}>(v:T)=>({...v,percentage:Math.round(v.present/v.total*10000)/100,low:v.present*100<v.total*q.threshold});
 res.json({success:true,threshold:q.threshold,month:q.month??null,subjects:[...byClass.values()].map(summarize),overall:[...overall.values()].map(summarize)});
}catch(e){next(e);}});
export default router;
