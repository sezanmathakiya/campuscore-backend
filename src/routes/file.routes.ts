import "dotenv/config";
import { Router } from "express";
import type { ErrorRequestHandler } from "express";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { detectAllowedMime, allowedFileTypes } from "../validators/file.validator.js";
import multer from "multer";
import { z, ZodError } from "zod";
import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET;

if (!url || !key || bucket !== "campuscore-files") {
    throw new Error("Invalid storage configuration");
}

const storage = createClient(url, key, {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    }
}).storage.from(bucket);

const allowed = allowedFileTypes;

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    }
});

const select = {
    id: true,
    original_name: true,
    mime_type: true,
    size_bytes: true,
    resource_type: true,
    created_at: true
} satisfies Prisma.study_filesSelect;

function serialize<T extends { size_bytes: bigint | null }>(file: T) {
    return {
        ...file,
        size_bytes: file.size_bytes === null
            ? null
            : file.size_bytes.toString()
    };
}

function owned(owner: string, id: string) {
    return {
        owner_id_id: {
            owner_id: owner,
            id
        }
    };
}

function validObjectPath(
    owner: string,
    path: string
): boolean {

    const parts = path.split("/");

    if (
        parts.length !== 2 ||
        parts[0] !== owner ||
        !parts[1]
    ) {
        return false;
    }

    const filename = parts[1];
    const dot = filename.lastIndexOf(".");

    if (dot < 1) return false;

    return z.uuid().safeParse(
        filename.slice(0, dot)
    ).success &&
    [...allowed.values()].includes(
        filename.slice(dot + 1)
    );
}

router.use(authenticate);

router.use((_req, res, next) => {
    if (!z.uuid().safeParse(res.locals.userId).success) {
        res.status(401).json({
            success: false,
            message: "Invalid session"
        });
        return;
    }

    next();
});

router.post("/files", upload.single("file"), async (req, res) => {

    const owner: string = res.locals.userId;
    const file = req.file;

    if (!file || !file.size) {
        res.status(400).json({
            success: false,
            message: "File is required"
        });
        return;
    }

    const mime = await detectAllowedMime(
        file.buffer,
        file.mimetype
    );
    if (!mime || !allowed.has(mime) || mime !== file.mimetype) {
        res.status(415).json({
            success: false,
            message: "Unsupported or mismatched file type"
        });
        return;
    }

    const extension = allowed.get(mime);
    const objectPath = `${owner}/${randomUUID()}.${extension}`;

    const uploadObject = () => storage.upload(
        objectPath,
        file.buffer,
        {
            contentType: mime,
            upsert: false
        }
    );

    let result = await uploadObject();

    for (let attempt = 1; result.error && attempt < 3; attempt++) {
        const error = result.error;
        const status = Number(
            (error as { statusCode?: string | number }).statusCode
        );

        const retryable =
            status === 408 ||
            status === 429 ||
            (status >= 500 && status <= 599);

        if (!retryable) break;

        console.warn(
            "Temporary storage upload failure",
            { attempt, status }
        );

        await new Promise(resolve =>
            setTimeout(resolve, attempt * 2000)
        );

        result = await uploadObject();
    }

    if (result.error) {
        throw new Error("Storage upload failed", {
            cause: result.error
        });
    }

    let record;

    try {
        record = await prisma.study_files.create({
            data: {
                owner_id: owner,
                original_name: file.originalname
                    .replace(/[\x00-\x1F\x7F]/g, "")
                    .slice(0, 255) || "file",
                url: `supabase://campuscore-files/${objectPath}`,
                public_id: objectPath,
                resource_type: mime.startsWith("image/")
                    ? "image"
                    : "raw",
                mime_type: mime,
                size_bytes: BigInt(file.size)
            },
            select
        });
    } catch (error) {
        const cleanup = await storage.remove([objectPath]);

        if (cleanup.error) {
            console.error("Upload cleanup failed:", objectPath);
        }

        throw error;
    }

    res.status(201).json({
        success: true,
        file: serialize(record)
    });
});

router.get("/files", async (req, res) => {

    const owner: string = res.locals.userId;

    const query = z.object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20)
    }).strict().parse(req.query);

    const where = { owner_id: owner };

    const [rows, total] = await prisma.$transaction([
        prisma.study_files.findMany({
            where,
            select,
            orderBy: [
                { created_at: "desc" },
                { id: "asc" }
            ],
            skip: (query.page - 1) * query.limit,
            take: query.limit
        }),
        prisma.study_files.count({ where })
    ]);

    res.json({
        success: true,
        files: rows.map(serialize),
        pagination: {
            ...query,
            total,
            totalPages: Math.ceil(total / query.limit)
        }
    });
});

router.get("/files/:id", async (req, res) => {

    const id = z.uuid().parse(req.params.id);

    const file = await prisma.study_files.findUniqueOrThrow({
        where: owned(res.locals.userId, id),
        select
    });

    res.json({
        success: true,
        file: serialize(file)
    });
});

router.get("/files/:id/download", async (req, res) => {

    const owner: string = res.locals.userId;
    const id = z.uuid().parse(req.params.id);

    const file = await prisma.study_files.findUniqueOrThrow({
        where: owned(owner, id),
        select: {
            public_id: true,
            url: true,
            original_name: true
        }
    });

    if (
        !validObjectPath(owner, file.public_id) ||
        file.url !== `supabase://campuscore-files/${file.public_id}`
    ) {
        res.status(409).json({
            success: false,
            message: "Legacy file requires migration"
        });
        return;
    }

    const result = await storage.createSignedUrl(
        file.public_id,
        300,
        { download: file.original_name }
    );

    if (result.error) {
        throw new Error("Download URL generation failed");
    }

    res.set("Cache-Control", "no-store");

    res.json({
        success: true,
        url: result.data.signedUrl,
        expiresIn: 300
    });
});

router.delete("/files/:id", async (req, res) => {

    const owner: string = res.locals.userId;
    const id = z.uuid().parse(req.params.id);

    const outcome = await prisma.$transaction(async tx => {
        // Lock the referenced row before checking attachments; FK inserts must wait.
        await tx.$queryRaw`SELECT id FROM campuscore.study_files WHERE owner_id = ${owner}::uuid AND id = ${id}::uuid FOR UPDATE`;
        const file = await tx.study_files.findUniqueOrThrow({
            where: owned(owner, id),
            select: { public_id: true, url: true }
        });
        if (!validObjectPath(owner, file.public_id) || file.url !== `supabase://campuscore-files/${file.public_id}`) return "legacy";
        if (await tx.study_materials.count({where:{owner_id:owner,file_id:id}}) ||
            await tx.submissions.count({where:{student_id:owner,file_id:id}}) ||
            await tx.academic_requests.count({where:{user_id:owner,file_id:id}})) return "attached";
        await tx.study_files.delete({where:owned(owner,id)});
        const result = await storage.remove([file.public_id]);
        if (result.error) throw new Error("Storage deletion failed");
        return "deleted";
    }, {timeout:60000});
    if(outcome!=="deleted") {
        res.status(409).json({success:false,message:outcome==="legacy"?"Legacy file requires migration":"File is attached to academic content"});
        return;
    }

    res.status(204).end();
});

router.post("/tasks/:id/files", async (req, res) => {

    const owner: string = res.locals.userId;
    const taskId = z.uuid().parse(req.params.id);

    const { file_id } = z.object({
        file_id: z.uuid()
    }).strict().parse(req.body);

    await prisma.task_files.create({
        data: {
            owner_id: owner,
            task_id: taskId,
            file_id
        }
    });

    res.status(201).json({
        success: true,
        task_id: taskId,
        file_id
    });
});

router.get("/tasks/:id/files", async (req, res) => {

    const owner: string = res.locals.userId;
    const taskId = z.uuid().parse(req.params.id);

    await prisma.tasks.findUniqueOrThrow({
        where: owned(owner, taskId),
        select: { id: true }
    });

    const rows = await prisma.task_files.findMany({
        where: {
            owner_id: owner,
            task_id: taskId
        },
        select: {
            study_files: { select }
        }
    });

    res.json({
        success: true,
        files: rows.map(row => serialize(row.study_files))
    });
});

router.delete("/tasks/:id/files/:fileId", async (req, res) => {

    const owner: string = res.locals.userId;

    const result = await prisma.task_files.deleteMany({
        where: {
            owner_id: owner,
            task_id: z.uuid().parse(req.params.id),
            file_id: z.uuid().parse(req.params.fileId)
        }
    });

    if (!result.count) {
        res.status(404).json({
            success: false,
            message: "Attachment not found"
        });
        return;
    }

    res.status(204).end();
});

const handleError: ErrorRequestHandler = (
    error, _req, res, next
) => {

    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof multer.MulterError) {
        res.status(
            error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        ).json({
            success: false,
            message: error.code
        });
        return;
    }

    if (error instanceof ZodError) {
        res.status(400).json({
            success: false,
            message: "Validation failed"
        });
        return;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {

        if (["P2025", "P2003"].includes(error.code)) {
            res.status(404).json({
                success: false,
                message: "Resource not found"
            });
            return;
        }

        if (error.code === "P2002") {
            res.status(409).json({
                success: false,
                message: "Attachment already exists"
            });
            return;
        }
    }

    console.error(
        "File API error:",
        error instanceof Error ? error.name : "Unknown"
    );

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};

router.use(handleError);

export default router;
