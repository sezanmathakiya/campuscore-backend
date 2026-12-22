import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";
import { prisma } from "../config/database.js";

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({success:false,message:"Authentication required"}); return;
  }
  let session;
  try { session = verifyToken(authorization.slice(7).trim()); }
  catch { res.status(401).json({success:false,message:"Invalid or expired token"}); return; }
  try {
    const user = await prisma.users.findUnique({where:{id:session.id},select:{active:true,token_version:true,memberships:{select:{role:true,college_id:true}}}});
    if (!user?.active || user.token_version !== session.version || user.memberships.length !== 1) {
      res.status(401).json({success:false,message:"Invalid session"}); return;
    }
    res.locals.userId = session.id;
    res.locals.role = user.memberships[0].role;
    res.locals.collegeId = user.memberships[0].college_id;
    next();
  } catch(error) { next(error); }
}
export function requireAdmin(_req: Request,res: Response,next: NextFunction) {
  if(res.locals.role !== "admin") { res.status(403).json({success:false,message:"Admin required"}); return; }
  next();
}
