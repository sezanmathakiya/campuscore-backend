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
router.post("/facultys",async(req,res,next)=>{try{
 const data=z.object({user_id:uuid,department_id:uuid,employee_number:z.string().trim().min(1).max(60)}).strict().parse(req.body);
 const item=await prisma.faculty_profiles.create({data:{...data,college_id:res.locals.collegeId as string}});res.status(201).json({success:true,item});
 }catch(e){next(e);}});
router.get("/facultys",async(req,res,next)=>{try{
 const q=page.parse(req.query);const where={college_id:res.locals.collegeId as string,employee_number:{contains:q.search,mode:"insensitive" as const}};
 const [items,total]=await prisma.$transaction([prisma.faculty_profiles.findMany({where,orderBy:{employee_number:"asc"},skip:(q.page-1)*q.limit,take:q.limit}),prisma.faculty_profiles.count({where})]);res.json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}});
export default router;
