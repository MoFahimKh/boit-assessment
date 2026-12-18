import { Router, type ErrorRequestHandler } from "express";
import multer from "multer";
import { db } from "./db.js";
import { extractDocument } from "./extract.js";
import { validateFile } from "./validate.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  defParamCharset: "utf8",
});

const insertDocument = db.prepare(`
  INSERT INTO documents (filename, size, status, reason, content)
  VALUES (@filename, @size, @status, @reason, @content)
  RETURNING *
`);

export const documentsRouter = Router();

documentsRouter.post("/", upload.single("file"), (req, res) => {
  const result = validateFile(req.file);
  if (!result.ok) {
    res
      .status(result.httpStatus)
      .json({ status: "failed", reason: result.reason });
    return;
  }

  const { file } = result;
  const document = insertDocument.get({
    filename: file.originalname,
    size: file.size,
    ...extractDocument(file.originalname, file.buffer),
  });
  res.status(201).json(document);
});

const handleUploadError: ErrorRequestHandler = (error, _req, res, next) => {
  if (!(error instanceof multer.MulterError)) {
    next(error);
    return;
  }
  const httpStatus = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
  res.status(httpStatus).json({ status: "failed", reason: error.message });
};

documentsRouter.use(handleUploadError);
