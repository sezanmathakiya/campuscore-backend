import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate, requireAdmin);
const name = z.string().trim().min(1).max(120);
const code = z.string().trim().min(1).max(40);
const uuid = z.uuid();
const page = z.object({page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),search:z.string().trim().max(120).default("")}).strict();
router.get("/departments", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.departments.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.departments.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/departments",async(req,res,next)=>{try{
 const data=z.object({name,code}).strict().parse(req.body);
 const item=await prisma.departments.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/departments/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.departments.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.get("/courses", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.courses.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.courses.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/courses",async(req,res,next)=>{try{
 const data=z.object({name,code,department_id:uuid}).strict().parse(req.body);
 const item=await prisma.courses.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/courses/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.courses.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.get("/academic-years", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.academic_years.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.academic_years.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/academic-years",async(req,res,next)=>{try{
 const data=z.object({name,code}).strict().parse(req.body);
 const item=await prisma.academic_years.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/academic-years/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.academic_years.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.get("/semesters", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.semesters.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.semesters.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/semesters",async(req,res,next)=>{try{
 const data=z.object({name,code,course_id:uuid,year_id:uuid}).strict().parse(req.body);
 const item=await prisma.semesters.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/semesters/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.semesters.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.get("/divisions", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.divisions.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.divisions.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/divisions",async(req,res,next)=>{try{
 const data=z.object({name,code,semester_id:uuid}).strict().parse(req.body);
 const item=await prisma.divisions.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/divisions/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.divisions.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.get("/academic-subjects", async(req,res,next)=>{try{
 const q=page.parse(req.query); const college=res.locals.collegeId as string;
 const where={college_id:college,OR:[{name:{contains:q.search,mode:"insensitive" as const}},{code:{contains:q.search,mode:"insensitive" as const}}]};
 const [items,total]=await prisma.$transaction([prisma.academic_subjects.findMany({where,orderBy:[{name:"asc"},{id:"asc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.academic_subjects.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post("/academic-subjects",async(req,res,next)=>{try{
 const data=z.object({name,code,semester_id:uuid}).strict().parse(req.body);
 const item=await prisma.academic_subjects.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.patch("/academic-subjects/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id);const data=z.object({name,code}).partial().strict().refine(v=>Object.keys(v).length>0).parse(req.body);
 const result=await prisma.academic_subjects.updateMany({where:{id,college_id:res.locals.collegeId as string},data});res.status(result.count?204:404).end();
 }catch(e){next(e);}});
router.post("/students",async(req,res,next)=>{try{
 const data=z.object({user_id:uuid,division_id:uuid,enrollment_number:z.string().trim().min(1).max(60)}).strict().parse(req.body);
 const item=await prisma.student_profiles.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.get("/students",async(req,res,next)=>{try{
 const q=page.parse(req.query);const where={college_id:res.locals.collegeId as string,enrollment_number:{contains:q.search,mode:"insensitive" as const}};
 const [items,total]=await prisma.$transaction([prisma.student_profiles.findMany({where,orderBy:{enrollment_number:"asc"},skip:(q.page-1)*q.limit,take:q.limit}),prisma.student_profiles.count({where})]);res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
router.post(["/facultys", "/faculties"],async(req,res,next)=>{try{
 const data=z.object({user_id:uuid,department_id:uuid,employee_number:z.string().trim().min(1).max(60)}).strict().parse(req.body);
 const item=await prisma.faculty_profiles.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.get(["/facultys", "/faculties"],async(req,res,next)=>{try{
 const q=page.parse(req.query);const where={college_id:res.locals.collegeId as string,employee_number:{contains:q.search,mode:"insensitive" as const}};
 const [items,total]=await prisma.$transaction([prisma.faculty_profiles.findMany({where,orderBy:{employee_number:"asc"},skip:(q.page-1)*q.limit,take:q.limit}),prisma.faculty_profiles.count({where})]);res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
const number = z.string().trim().min(1).max(60);
router.patch("/students/:id",async(req,res,next)=>{try{
 const data=z.object({enrollment_number:number}).strict().parse(req.body);
 const result=await prisma.student_profiles.updateMany({where:{user_id:uuid.parse(req.params.id),college_id:res.locals.collegeId as string},data});
 res.status(result.count?204:404).end();
}catch(e){next(e);}});
router.patch("/faculties/:id",async(req,res,next)=>{try{
 const data=z.object({employee_number:number}).strict().parse(req.body);
 const result=await prisma.faculty_profiles.updateMany({where:{user_id:uuid.parse(req.params.id),college_id:res.locals.collegeId as string},data});
 res.status(result.count?204:404).end();
}catch(e){next(e);}});
router.post("/classes",async(req,res,next)=>{try{
 const data=z.object({division_id:uuid,academic_subject_id:uuid,faculty_id:uuid}).strict().parse(req.body);
 const college_id=res.locals.collegeId as string;
 const item=await prisma.$transaction(async tx=>{
  const division=await tx.divisions.findFirst({where:{id:data.division_id,college_id}});
  const subject=await tx.academic_subjects.findFirst({where:{id:data.academic_subject_id,college_id}});
  const faculty=await tx.faculty_profiles.findFirst({where:{user_id:data.faculty_id,college_id}});
  if(!division||!subject||!faculty||division.semester_id!==subject.semester_id)return null;
  const semester=await tx.semesters.findFirst({where:{id:division.semester_id,college_id}});
  const course=semester&&await tx.courses.findFirst({where:{id:semester.course_id,college_id}});
  const active=await tx.users.findFirst({where:{id:data.faculty_id,active:true}});
  if(!semester||!course||course.department_id!==faculty.department_id||!active)return null;
  return tx.classes.create({data:{...data,college_id,term:semester.code,division:division.code,subject:subject.code}});
 },{isolationLevel:"Serializable"});
 if(!item){res.status(400).json({success:false,message:"Invalid academic allocation"});return;}
 res.status(201).json({success:true,item});
}catch(e){next(e);}});
router.get("/classes",async(req,res,next)=>{try{
 const q=page.parse(req.query);const where={college_id:res.locals.collegeId as string,subject:{contains:q.search,mode:"insensitive" as const}};
 const [items,total]=await prisma.$transaction([prisma.classes.findMany({where,orderBy:{id:"asc"},skip:(q.page-1)*q.limit,take:q.limit}),prisma.classes.count({where})]);
 const closed=await prisma.$queryRaw<{id:string}[]>`SELECT c.id FROM campuscore.classes c JOIN campuscore.divisions d ON d.id=c.division_id JOIN campuscore.semesters s ON s.id=d.semester_id JOIN campuscore.academic_years y ON y.id=s.year_id WHERE c.college_id=${res.locals.collegeId}::uuid AND y.archived_at IS NOT NULL`;
 const blocked=new Set(closed.map(c=>c.id));
 res.json({success:true,items:items.map(c=>({...c,parent_archived:blocked.has(c.id),effective_archived:!!c.archived_at||blocked.has(c.id)})),pagination:{page:q.page,limit:q.limit,total}});
}catch(e){next(e);}});
router.post("/classes/:id/enrollments",async(req,res,next)=>{try{
 const class_id=uuid.parse(req.params.id);const {student_id}=z.object({student_id:uuid}).strict().parse(req.body);const college_id=res.locals.collegeId as string;
 const item=await prisma.$transaction(async tx=>{
  const cls=await tx.classes.findFirst({where:{id:class_id,college_id}});
  const student=await tx.student_profiles.findFirst({where:{user_id:student_id,college_id}});
  const active=await tx.users.findFirst({where:{id:student_id,active:true}});
  if(!cls?.division_id||!student||!active||cls.division_id!==student.division_id)return null;
  return tx.enrollments.create({data:{college_id,class_id,student_id}});
 },{isolationLevel:"Serializable"});
 if(!item){res.status(400).json({success:false,message:"Invalid student allocation"});return;}
 res.status(201).json({success:true,item});
}catch(e){next(e);}});
router.get("/classes/:id/enrollments",async(req,res,next)=>{try{
 const class_id=uuid.parse(req.params.id);const college_id=res.locals.collegeId as string;const q=page.parse(req.query);
 if(!await prisma.classes.findFirst({where:{id:class_id,college_id}})){res.status(404).end();return;}
 const where={class_id,college_id};
 const [items,total]=await prisma.$transaction([prisma.enrollments.findMany({where,orderBy:{student_id:"asc"},skip:(q.page-1)*q.limit,take:q.limit}),prisma.enrollments.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
}catch(e){next(e);}});
router.delete("/departments/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id); const college_id=res.locals.collegeId as string;
 const result=await prisma.departments.deleteMany({where:{id,college_id}});
 if(!result.count){res.status(404).json({success:false,message:"Record not found"});return;}
 res.status(204).end();
}catch(e){
 if(typeof e==="object"&&e!==null&&"code" in e&&e.code==="P2003"){res.status(409).json({success:false,message:"Cannot delete: record is linked to other academic data"});return;}
 next(e);
}});
router.delete("/courses/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id); const college_id=res.locals.collegeId as string;
 const result=await prisma.courses.deleteMany({where:{id,college_id}});
 if(!result.count){res.status(404).json({success:false,message:"Record not found"});return;}
 res.status(204).end();
}catch(e){
 if(typeof e==="object"&&e!==null&&"code" in e&&e.code==="P2003"){res.status(409).json({success:false,message:"Cannot delete: record is linked to other academic data"});return;}
 next(e);
}});
router.delete("/semesters/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id); const college_id=res.locals.collegeId as string;
 const result=await prisma.semesters.deleteMany({where:{id,college_id}});
 if(!result.count){res.status(404).json({success:false,message:"Record not found"});return;}
 res.status(204).end();
}catch(e){
 if(typeof e==="object"&&e!==null&&"code" in e&&e.code==="P2003"){res.status(409).json({success:false,message:"Cannot delete: record is linked to other academic data"});return;}
 next(e);
}});
router.delete("/divisions/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id); const college_id=res.locals.collegeId as string;
 const result=await prisma.divisions.deleteMany({where:{id,college_id}});
 if(!result.count){res.status(404).json({success:false,message:"Record not found"});return;}
 res.status(204).end();
}catch(e){
 if(typeof e==="object"&&e!==null&&"code" in e&&e.code==="P2003"){res.status(409).json({success:false,message:"Cannot delete: record is linked to other academic data"});return;}
 next(e);
}});
router.delete("/academic-subjects/:id",async(req,res,next)=>{try{
 const id=uuid.parse(req.params.id); const college_id=res.locals.collegeId as string;
 const result=await prisma.academic_subjects.deleteMany({where:{id,college_id}});
 if(!result.count){res.status(404).json({success:false,message:"Record not found"});return;}
 res.status(204).end();
}catch(e){
 if(typeof e==="object"&&e!==null&&"code" in e&&e.code==="P2003"){res.status(409).json({success:false,message:"Cannot delete: record is linked to other academic data"});return;}
 next(e);
}});

router.patch("/:resource/:id/archive",async(req,res,next)=>{try{
 const resource=z.enum(["academic-years","classes"]).parse(req.params.resource);
 const id=uuid.parse(req.params.id); const {action}=z.object({action:z.enum(["archive","restore"])}).strict().parse(req.body);
 const college_id=res.locals.collegeId as string; const actor=res.locals.userId as string;
 const status=await prisma.$transaction(async tx=>{
 const where={id,college_id};
 const row=resource==="classes"?await tx.classes.findFirst({where}):await tx.academic_years.findFirst({where});
 if(!row)return 404;
 if(Boolean(row.archived_at)===(action==="archive"))return 409;
 const data={archived_at:action==="archive"?new Date():null};
 if(resource==="classes")await tx.classes.updateMany({where,data});else await tx.academic_years.updateMany({where,data});
 await tx.account_audit.create({data:{actor_id:actor,target_id:id,college_id,action:`academic.${resource}.${action}`}});
 return 204;
 },{isolationLevel:"Serializable"});
 res.status(status).end();
}catch(e){next(e);}});
router.get("/audit",async(req,res,next)=>{try{
 const q=page.extend({action:z.string().trim().max(100).default("")}).parse(req.query);
 const college_id=res.locals.collegeId as string;
 const where={college_id,action:{contains:q.action,mode:"insensitive" as const},...(q.search?{OR:[{action:{contains:q.search,mode:"insensitive" as const}},...(z.uuid().safeParse(q.search).success?[{actor_id:q.search},{target_id:q.search}]:[])]}:{})};
 const [items,total]=await prisma.$transaction([prisma.account_audit.findMany({where,orderBy:[{created_at:"desc"},{id:"desc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.account_audit.count({where})]);
 res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
}catch(e){next(e);}});

export default router;
