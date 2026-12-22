import { fileTypeFromBuffer } from "file-type";

export const allowedFileTypes = new Map([
    ["application/pdf", "pdf"],
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
    ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "pptx"],
    ["text/plain", "txt"]
]);

export async function detectAllowedMime(
    buffer: Buffer,
    declaredMime: string
): Promise<string | undefined> {

    if (
        !buffer.length ||
        !allowedFileTypes.has(declaredMime)
    ) {
        return undefined;
    }

    let detected;

    try {
        detected = await fileTypeFromBuffer(buffer);
    } catch {
        return undefined;
    }

    let mime: string | undefined = detected?.mime;

    if (!mime && declaredMime === "text/plain") {

        try {

            const text = new TextDecoder("utf-8", {
                fatal: true
            }).decode(buffer);

            if (
                !/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)
            ) {
                mime = "text/plain";
            }

        } catch {
            return undefined;
        }
    }

    return mime &&
        mime === declaredMime &&
        allowedFileTypes.has(mime)
            ? mime
            : undefined;
}
