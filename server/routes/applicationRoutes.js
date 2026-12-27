const express = require("express");
const multer = require("multer");

const router = express.Router();

const {
  submitApplication,
  getMyApplications,
  getAllApplications,
  addApplicationDocuments,
  downloadApplicationDocument,
  deleteApplicationDocument,
  updateApplicationStatus
} = require("../controllers/applicationController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

const storage = multer.memoryStorage();

const allowedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png"
];

const upload = multer({
  storage,

  limits: {
    fileSize: 3 * 1024 * 1024,
    files: 3,
    fields: 2,
    fieldSize: 100000,
    fieldNameSize: 64,
    fieldArrayIndexLimit: 0,
    parts: 6
  },

  fileFilter: (req, file, cb) => {
    if (
      allowedMimeTypes.includes(
        file.mimetype
      )
    ) {
      return cb(null, true);
    }

    const error = new Error(
      "Only PDF, JPG, JPEG and PNG files are allowed"
    );

    error.statusCode = 400;

    return cb(error);
  }
});

const uploadDocuments = (req, res, next) => {
  upload.array("documents", 3)(
    req,
    res,
    (error) => {
      if (!error) {
        return next();
      }

      if (
        error instanceof multer.MulterError
      ) {
        if (
          error.code === "LIMIT_FILE_SIZE"
        ) {
          return res.status(413).json({
            message:
              "Each document must be 3 MB or smaller"
          });
        }

        if (
          error.code === "LIMIT_FILE_COUNT" ||
          error.code === "LIMIT_UNEXPECTED_FILE"
        ) {
          return res.status(400).json({
            message:
              "Maximum 3 documents are allowed. Use documents as the file field name."
          });
        }

        return res.status(400).json({
          message: error.message
        });
      }

      return res.status(400).json({
        message:
          error.message ||
          "Document upload failed"
      });
    }
  );
};

router.post(
  "/",
  protect,
  authorizeRoles("exhibitor"),
  uploadDocuments,
  submitApplication
);

router.get(
  "/my",
  protect,
  authorizeRoles("exhibitor"),
  getMyApplications
);

router.post(
  "/:id/documents",
  protect,
  authorizeRoles("exhibitor"),
  uploadDocuments,
  addApplicationDocuments
);

router.delete(
  "/:id/documents/:documentId",
  protect,
  authorizeRoles("exhibitor"),
  deleteApplicationDocument
);

router.get(
  "/:id/documents/:documentId",
  protect,
  downloadApplicationDocument
);

router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  getAllApplications
);

router.put(
  "/:id/status",
  protect,
  authorizeRoles("admin"),
  updateApplicationStatus
);

module.exports = router;
