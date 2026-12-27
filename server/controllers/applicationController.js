const mongoose = require("mongoose");

const ExhibitorApplication = require("../models/ExhibitorApplication");
const ExhibitorProfile = require("../models/ExhibitorProfile");
const Expo = require("../models/Expo");

const MAX_DOCUMENTS = 3;
const MAX_FILE_SIZE = 3 * 1024 * 1024;

const isValidId = (id) => {
  return (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
};

const createRequestError = (message, statusCode = 400) => {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
};

const handleControllerError = (res, error) => {
  if (error.code === 11000) {
    return res.status(400).json({
      message: "You have already applied for this expo"
    });
  }

  if (error.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message
    });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({
      message: error.message
    });
  }

  console.error("Application Error:", error);

  return res.status(500).json({
    message: "Something went wrong while processing your request"
  });
};

const detectFileType = (buffer) => {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }

  if (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString() === "%PDF-"
  ) {
    return {
      mimeType: "application/pdf",
      extensions: [".pdf"]
    };
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      mimeType: "image/jpeg",
      extensions: [".jpg", ".jpeg"]
    };
  }

  const pngSignature = Buffer.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a
  ]);

  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(pngSignature)
  ) {
    return {
      mimeType: "image/png",
      extensions: [".png"]
    };
  }

  return null;
};

const prepareDocuments = (files = []) => {
  if (!Array.isArray(files)) {
    throw createRequestError("Invalid documents");
  }

  if (files.length > MAX_DOCUMENTS) {
    throw createRequestError(
      "Maximum 3 documents are allowed"
    );
  }

  return files.map((file) => {
    if (
      !Buffer.isBuffer(file.buffer) ||
      file.buffer.length === 0
    ) {
      throw createRequestError(
        "Empty or invalid files are not allowed"
      );
    }

    if (file.buffer.length > MAX_FILE_SIZE) {
      throw createRequestError(
        "Each document must be 3 MB or smaller",
        413
      );
    }

    const detectedType = detectFileType(file.buffer);

    if (!detectedType) {
      throw createRequestError(
        "Only valid PDF, JPG, JPEG and PNG files are allowed"
      );
    }

    const originalName = String(
      file.originalname || "document"
    )
      .split(/[\\/]/)
      .pop();

    const extensionIndex =
      originalName.lastIndexOf(".");

    const extension =
      extensionIndex >= 0
        ? originalName
            .substring(extensionIndex)
            .toLowerCase()
        : "";

    if (
      !detectedType.extensions.includes(extension)
    ) {
      throw createRequestError(
        "File extension does not match the actual file type"
      );
    }

    const safeBaseName =
      originalName
        .substring(0, extensionIndex)
        .replace(/[^a-zA-Z0-9._ -]/g, "_")
        .substring(0, 120)
        .trim() || "document";

    const safeName =
      safeBaseName + extension;

    return {
      _id: new mongoose.Types.ObjectId(),
      originalName: safeName,
      mimeType: detectedType.mimeType,
      size: file.buffer.length,
      data: file.buffer,
      uploadedAt: new Date()
    };
  });
};

const serializeApplication = (application) => {
  if (!application) {
    return null;
  }

  const result = application.toJSON();

  result.documents = (
    result.documents || []
  ).map((document) => ({
    _id: document._id,
    originalName: document.originalName,
    mimeType: document.mimeType,
    size: document.size,
    uploadedAt: document.uploadedAt
  }));

  return result;
};

const submitApplication = async (req, res) => {
  try {
    const {
      expo,
      applicationDescription
    } = req.body || {};

    if (
      !expo ||
      typeof applicationDescription !== "string" ||
      !applicationDescription.trim()
    ) {
      return res.status(400).json({
        message:
          "Expo and application description are required"
      });
    }

    if (
      applicationDescription.trim().length > 10000
    ) {
      return res.status(400).json({
        message:
          "Application description cannot exceed 10000 characters"
      });
    }

    if (!isValidId(expo)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const exhibitorProfile =
      await ExhibitorProfile.findOne({
        user: req.user._id
      });

    if (!exhibitorProfile) {
      return res.status(400).json({
        message:
          "Please create your exhibitor profile first"
      });
    }

    const selectedExpo =
      await Expo.findById(expo);

    if (!selectedExpo) {
      return res.status(404).json({
        message: "Expo not found"
      });
    }

    if (selectedExpo.status !== "published") {
      return res.status(400).json({
        message:
          "Applications are only allowed for published expos"
      });
    }

    if (
      selectedExpo.registrationDeadline &&
      new Date() >
        new Date(selectedExpo.registrationDeadline)
    ) {
      return res.status(400).json({
        message:
          "Expo registration deadline has passed"
      });
    }

    const existingApplication =
      await ExhibitorApplication.findOne({
        exhibitor: req.user._id,
        expo
      }).select("_id");

    if (existingApplication) {
      return res.status(400).json({
        message:
          "You have already applied for this expo"
      });
    }

    const documents = prepareDocuments(
      req.files || []
    );

    const application =
      await ExhibitorApplication.create({
        exhibitor: req.user._id,
        expo,
        companyName:
          exhibitorProfile.companyName,
        applicationDescription:
          applicationDescription.trim(),
        documents
      });

    return res.status(201).json({
      message:
        "Exhibitor application submitted successfully",
      application:
        serializeApplication(application)
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const getMyApplications = async (req, res) => {
  try {
    const applications =
      await ExhibitorApplication.find({
        exhibitor: req.user._id
      })
        .select("-documents.data")
        .populate(
          "expo",
          "title venue location startDate endDate"
        )
        .sort({
          createdAt: -1
        });

    return res.status(200).json({
      message:
        "Your applications fetched successfully",

      totalApplications:
        applications.length,

      applications: applications.map(
        serializeApplication
      )
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const getAllApplications = async (req, res) => {
  try {
    const applications =
      await ExhibitorApplication.find()
        .select("-documents.data")
        .populate(
          "exhibitor",
          "name email"
        )
        .populate(
          "expo",
          "title venue location startDate endDate"
        )
        .sort({
          createdAt: -1
        });

    return res.status(200).json({
      message:
        "All exhibitor applications fetched successfully",

      totalApplications:
        applications.length,

      applications: applications.map(
        serializeApplication
      )
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const addApplicationDocuments = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid Application ID"
      });
    }

    if (
      !req.files ||
      req.files.length === 0
    ) {
      return res.status(400).json({
        message:
          "Please select at least one document"
      });
    }

    const newDocuments =
      prepareDocuments(req.files);

    const application =
      await ExhibitorApplication.findOneAndUpdate(
        {
          _id: id,
          exhibitor: req.user._id,
          status: "pending",

          $expr: {
            $lte: [
              {
                $size: {
                  $ifNull: [
                    "$documents",
                    []
                  ]
                }
              },
              MAX_DOCUMENTS - newDocuments.length
            ]
          }
        },
        {
          $push: {
            documents: {
              $each: newDocuments
            }
          }
        },
        {
          new: true,
          runValidators: true
        }
      ).select("-documents.data");

    if (!application) {
      const existingApplication =
        await ExhibitorApplication.findOne({
          _id: id,
          exhibitor: req.user._id
        }).select("status");

      if (!existingApplication) {
        return res.status(404).json({
          message: "Application not found"
        });
      }

      if (
        existingApplication.status !== "pending"
      ) {
        return res.status(400).json({
          message:
            "Documents can only be added to pending applications"
        });
      }

      return res.status(400).json({
        message:
          "Maximum 3 documents are allowed per application"
      });
    }

    return res.status(200).json({
      message:
        "Documents uploaded successfully",

      totalDocuments:
        application.documents.length,

      application:
        serializeApplication(application)
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const downloadApplicationDocument = async (req, res) => {
  try {
    const {
      id,
      documentId
    } = req.params;

    if (
      !isValidId(id) ||
      !isValidId(documentId)
    ) {
      return res.status(400).json({
        message:
          "Invalid Application or Document ID"
      });
    }

    const role = req.user.role;

    if (
      !["admin", "exhibitor"].includes(role)
    ) {
      return res.status(403).json({
        message:
          "You are not authorized to access documents"
      });
    }

    const filter = {
      _id: id,
      "documents._id": documentId
    };

    // Exhibitors can access only their own documents.
    // Admin can review all application documents.

    if (role === "exhibitor") {
      filter.exhibitor = req.user._id;
    }

    const application =
      await ExhibitorApplication.findOne(
        filter
      ).select("+documents.data");

    if (!application) {
      return res.status(404).json({
        message:
          "Application document not found"
      });
    }

    const document =
      application.documents.id(documentId);

    if (
      !document ||
      !document.data ||
      !Buffer.isBuffer(document.data)
    ) {
      return res.status(404).json({
        message: "Document not found"
      });
    }

    // Force download rather than inline execution.

    res.attachment(document.originalName);

    res.set({
      "Content-Type":
        "application/octet-stream",

      "Content-Length":
        String(document.data.length),

      "X-Content-Type-Options":
        "nosniff",

      "Cache-Control":
        "private, no-store"
    });

    return res.send(document.data);

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const deleteApplicationDocument = async (req, res) => {
  try {
    const {
      id,
      documentId
    } = req.params;

    if (
      !isValidId(id) ||
      !isValidId(documentId)
    ) {
      return res.status(400).json({
        message:
          "Invalid Application or Document ID"
      });
    }

    const application =
      await ExhibitorApplication.findOneAndUpdate(
        {
          _id: id,
          exhibitor: req.user._id,
          status: "pending",
          "documents._id": documentId
        },
        {
          $pull: {
            documents: {
              _id:
                new mongoose.Types.ObjectId(
                  documentId
                )
            }
          }
        },
        {
          new: true,
          runValidators: true
        }
      ).select("-documents.data");

    if (!application) {
      const existingApplication =
        await ExhibitorApplication.findOne({
          _id: id,
          exhibitor: req.user._id
        }).select("status");

      if (!existingApplication) {
        return res.status(404).json({
          message: "Application not found"
        });
      }

      if (
        existingApplication.status !== "pending"
      ) {
        return res.status(400).json({
          message:
            "Documents can only be deleted from pending applications"
        });
      }

      return res.status(404).json({
        message: "Document not found"
      });
    }

    return res.status(200).json({
      message:
        "Document deleted successfully",

      totalDocuments:
        application.documents.length,

      application:
        serializeApplication(application)
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

const updateApplicationStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      status,
      adminRemarks
    } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid Application ID"
      });
    }

    if (
      !["approved", "rejected"].includes(status)
    ) {
      return res.status(400).json({
        message:
          "Status must be approved or rejected"
      });
    }

    const updateData = {
      status
    };

    if (adminRemarks !== undefined) {
      if (
        typeof adminRemarks !== "string" ||
        adminRemarks.length > 10000
      ) {
        return res.status(400).json({
          message: "Invalid admin remarks"
        });
      }

      updateData.adminRemarks =
        adminRemarks.trim();
    }

    const application =
      await ExhibitorApplication.findByIdAndUpdate(
        id,
        {
          $set: updateData
        },
        {
          new: true,
          runValidators: true
        }
      ).select("-documents.data");

    if (!application) {
      return res.status(404).json({
        message: "Application not found"
      });
    }

    return res.status(200).json({
      message:
        "Application status updated successfully",

      application:
        serializeApplication(application)
    });

  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  submitApplication,
  getMyApplications,
  getAllApplications,
  addApplicationDocuments,
  downloadApplicationDocument,
  deleteApplicationDocument,
  updateApplicationStatus
};
