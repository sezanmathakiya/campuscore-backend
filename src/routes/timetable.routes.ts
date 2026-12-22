import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate);
const uuid = z.uuid();
const instant = z.iso.datetime({offset:true});
const interval = z.object({from:instant,to:instant}).strict().refine(v=>Date.parse(v.to)>Date.parse(v.from)&&Date.parse(v.to)-Date.parse(v.from)<=7*86400000);
const schedule = z.object({class_id:uuid,classroom_id:uuid,starts_at:instant,ends_at:instant}).strict().refine(v=>Date.parse(v.ends_at)>Date.parse(v.starts_at));
router.post("/classrooms",requireAdmin,async(req,res,next)=>{try{
 const data=z.object({code:z.string().trim().min(1).max(50),capacity:z.number().int().min(1).max(10000)}).strict().parse(req.body);
 const item=await prisma.classrooms.create({data:{...data,college_id:res.locals.collegeId}});
 res.status(201).json({success:true,item});
}catch(e){next(e);}});
router.get("/classrooms",requireAdmin,async(_req,res,next)=>{try{
 const items=await prisma.classrooms.findMany({where:{college_id:res.locals.collegeId},orderBy:{code:"asc"},take:500});res.json({success:true,items});
}catch(e){next(e);}});
router.post("/lectures",requireAdmin,async(req,res,next)=>{try{
 const v=schedule.parse(req.body);const college_id=res.locals.collegeId as string;
 const starts_at=new Date(v.starts_at),ends_at=new Date(v.ends_at);
 const result=await prisma.$transaction(async tx=>{
  const cls=await tx.classes.findFirst({where:{id:v.class_id,college_id}});
  const room=await tx.classrooms.findFirst({where:{id:v.classroom_id,college_id}});
  if(!cls||!room||!cls.division_id)return {status:404,message:"Class or classroom not found"};
  const count=await tx.enrollments.count({where:{class_id:cls.id}});
  if(count>room.capacity)return {status:409,message:"Classroom capacity exceeded"};
  const conflict=await tx.lectures.findFirst({where:{starts_at:{lt:ends_at},ends_at:{gt:starts_at},classes:{college_id},OR:[{classroom_id:room.id},{classes:{faculty_id:cls.faculty_id}},{classes:{division_id:cls.division_id}}]}});
  if(conflict)return {status:409,message:"Faculty, division or classroom timing conflict"};
  const item=await tx.lectures.create({data:{class_id:cls.id,classroom_id:room.id,starts_at,ends_at}});
  return {status:201,item};
 },{isolationLevel:"Serializable"});
 res.status(result.status).json({success:result.status===201,...result});
}catch(e){next(e);}});
// Reschedule only future lectures without recorded attendance.
router.patch("/lectures/:id",requireAdmin,async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);
 const v=z.object({classroom_id:uuid,starts_at:instant,ends_at:instant}).strict().refine(v=>Date.parse(v.ends_at)>Date.parse(v.starts_at)).parse(req.body);
 const college_id=res.locals.collegeId as string;
 const starts_at=new Date(v.starts_at),ends_at=new Date(v.ends_at);
 if(starts_at<=new Date())return res.status(400).json({success:false,message:"New lecture must be in future"});
 const result=await prisma.$transaction(async tx=>{
  const lecture=await tx.lectures.findFirst({where:{id,classes:{college_id}},include:{classes:true}});
  const room=await tx.classrooms.findFirst({where:{id:v.classroom_id,college_id}});
  if(!lecture||!room||!lecture.classes.division_id)return {status:404,message:"Lecture or classroom not found"};
  if(lecture.starts_at<=new Date()||await tx.attendance.count({where:{lecture_id:id}}))return {status:409,message:"Lecture cannot be rescheduled"};
  if(await tx.enrollments.count({where:{class_id:lecture.class_id}})>room.capacity)return {status:409,message:"Classroom capacity exceeded"};
  const conflict=await tx.lectures.findFirst({where:{id:{not:id},starts_at:{lt:ends_at},ends_at:{gt:starts_at},classes:{college_id},OR:[{classroom_id:room.id},{classes:{faculty_id:lecture.classes.faculty_id}},{classes:{division_id:lecture.classes.division_id}}]}});
  if(conflict)return {status:409,message:"Faculty, division or classroom timing conflict"};
  const item=await tx.lectures.update({where:{id},data:{classroom_id:room.id,starts_at,ends_at}});
  return {status:200,item};
 },{isolationLevel:"Serializable"});
 res.status(result.status).json({success:result.status===200,...result});
}catch(e){next(e);}});
// Generate a bounded series using ISO weekdays (Monday=1, Sunday=7) in IST.
router.post("/lectures/recurring",requireAdmin,async(req,res,next)=>{try{
 const v=z.object({class_id:uuid,classroom_id:uuid,start_date:z.iso.date(),end_date:z.iso.date(),weekdays:z.array(z.number().int().min(1).max(7)).min(1).max(7),start_time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),end_time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)}).strict().parse(req.body);
 const college_id=res.locals.collegeId as string;
 const first=Date.parse(v.start_date+"T00:00:00Z"),last=Date.parse(v.end_date+"T00:00:00Z");
 if(last<first||last-first>183*86400000||v.end_time<=v.start_time||new Set(v.weekdays).size!==v.weekdays.length)return res.status(400).json({success:false,message:"Invalid recurring schedule"});
 const slots:{starts_at:Date;ends_at:Date}[]=[];
 for(let day=first;day<=last;day+=86400000){
  const date=new Date(day);if(!v.weekdays.includes(date.getUTCDay()||7))continue;
  const iso=date.toISOString().slice(0,10);
  slots.push({starts_at:new Date(iso+"T"+v.start_time+":00+05:30"),ends_at:new Date(iso+"T"+v.end_time+":00+05:30")});
 }
 if(!slots.length||slots.length>100||slots[0].starts_at<=new Date())return res.status(400).json({success:false,message:"Select 1 to 100 future lectures"});
 const result=await prisma.$transaction(async tx=>{
  const cls=await tx.classes.findFirst({where:{id:v.class_id,college_id}});
  const room=await tx.classrooms.findFirst({where:{id:v.classroom_id,college_id}});
  if(!cls||!room||!cls.division_id)return {status:404,message:"Class or classroom not found"};
  if(await tx.enrollments.count({where:{class_id:cls.id}})>room.capacity)return {status:409,message:"Classroom capacity exceeded"};
  const conflict=await tx.lectures.findFirst({where:{classes:{college_id},AND:[{OR:[{classroom_id:room.id},{classes:{faculty_id:cls.faculty_id}},{classes:{division_id:cls.division_id}}]},{OR:slots.map(s=>({starts_at:{lt:s.ends_at},ends_at:{gt:s.starts_at}}))}]}});
  if(conflict)return {status:409,message:"Recurring schedule conflicts with existing lecture"};
  const items=await tx.lectures.createManyAndReturn({data:slots.map(s=>({...s,class_id:cls.id,classroom_id:room.id}))});
  return {status:201,items,count:items.length};
 },{isolationLevel:"Serializable"});
 res.status(result.status).json({success:result.status===201,...result});
}catch(e){next(e);}});
router.get("/lectures",async(req,res,next)=>{try{
 const q=interval.parse(req.query);const role=res.locals.role;
 const items=await prisma.lectures.findMany({where:{starts_at:{lt:new Date(q.to)},ends_at:{gt:new Date(q.from)},classes:{college_id:res.locals.collegeId,...(role==="faculty"?{faculty_id:res.locals.userId}:role==="student"?{enrollments:{some:{student_id:res.locals.userId}}}:{})}},include:{classes:{select:{subject:true,division:true,faculty_id:true}}},orderBy:{starts_at:"asc"}});
 res.json({success:true,items});
}catch(e){next(e);}});
router.delete("/lectures/:id",requireAdmin,async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);
 const status=await prisma.$transaction(async tx=>{
  const lecture=await tx.lectures.findFirst({where:{id,classes:{college_id:res.locals.collegeId}}});
  if(!lecture)return 404;
  if(lecture.starts_at<=new Date()||await tx.attendance.count({where:{lecture_id:id}}))return 409;
  await tx.lectures.delete({where:{id}});return 204;
 },{isolationLevel:"Serializable"});
 if(status===204)res.status(204).end();else res.status(status).json({success:false,message:"Lecture unavailable for cancellation"});
}catch(e){next(e);}});
export default router;
