const User = require("../models/User");
const ExhibitorProfile = require("../models/ExhibitorProfile");
const ExhibitorApplication = require("../models/ExhibitorApplication");
const Expo = require("../models/Expo");
const Booth = require("../models/Booth");
const Product = require("../models/Product");

const createProfile = async (req, res) => {
  try {
    const {
      companyName,
      industry,
      description,
      website,
      phone,
      address,
      logo
    } = req.body;

    if (
      !companyName ||
      !industry ||
      !description ||
      !phone ||
      !address
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    const existingProfile = await ExhibitorProfile.findOne({
      user: req.user._id
    });

    if (existingProfile) {
      return res.status(400).json({
        message: "Exhibitor profile already exists"
      });
    }

    const profile = await ExhibitorProfile.create({
      user: req.user._id,
      companyName,
      industry,
      description,
      website,
      phone,
      address,
      logo
    });

    res.status(201).json({
      message: "Exhibitor profile created successfully",
      profile
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const getMyProfile = async (req, res) => {
  try {
    const profile = await ExhibitorProfile.findOne({
      user: req.user._id
    }).populate("user", "name email");

    if (!profile) {
      return res.status(404).json({
        message: "Exhibitor profile not found"
      });
    }

    res.status(200).json({
      message: "Exhibitor profile fetched successfully",
      profile
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const profile = await ExhibitorProfile.findOne({
      user: req.user._id
    });

    if (!profile) {
      return res.status(404).json({
        message: "Exhibitor profile not found"
      });
    }

    const allowedFields = [
      "companyName",
      "industry",
      "description",
      "website",
      "phone",
      "address",
      "logo"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        profile[field] = req.body[field];
      }
    });

    await profile.save();

    res.status(200).json({
      message: "Exhibitor profile updated successfully",
      profile
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const deleteProfile = async (req, res) => {
  try {
    const profile = await ExhibitorProfile.findOne({
      user: req.user._id
    });

    if (!profile) {
      return res.status(404).json({
        message: "Exhibitor profile not found"
      });
    }

    await profile.deleteOne();

    res.status(200).json({
      message: "Exhibitor profile deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const searchExhibitors = async (req, res) => {
  try {
    const { search, industry } = req.query;

    const approvedApplications = await ExhibitorApplication.distinct(
      "exhibitor",
      { status: "approved" }
    );

    const filter = {
      user: { $in: approvedApplications }
    };

    if (search && search.trim()) {
      filter.companyName = {
        $regex: search.trim(),
        $options: "i"
      };
    }

    if (industry && industry.trim()) {
      filter.industry = {
        $regex: industry.trim(),
        $options: "i"
      };
    }

    const exhibitors = await ExhibitorProfile.find(filter)
      .select("companyName industry description website logo")
      .sort({ companyName: 1 });

    res.status(200).json({
      message: "Exhibitors fetched successfully",
      totalExhibitors: exhibitors.length,
      exhibitors
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const getAllExhibitors = async (req, res) => {
  try {
    const users = await User.find({
      role: "exhibitor"
    })
      .select("name email createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const profiles = await ExhibitorProfile.find({
      user: { $in: users.map((user) => user._id) }
    }).lean();

    const profileMap = new Map(
      profiles.map((profile) => [
        profile.user.toString(),
        profile
      ])
    );

    const exhibitors = users.map((user) => ({
      ...user,
      profile: profileMap.get(user._id.toString()) || null
    }));

    res.status(200).json({
      message: "All exhibitors fetched successfully",
      totalExhibitors: exhibitors.length,
      exhibitors
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Validate MongoDB ObjectId
const isValidObjectId = (value) => {
  return (
    typeof value === "string" &&
    /^[a-fA-F0-9]{24}$/.test(value)
  );
};

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const formatFloorPosition = (booth) => {
  const validPosition =
    Number.isInteger(booth.floorRow) &&
    Number.isInteger(booth.floorColumn) &&
    booth.floorRow >= 1 &&
    booth.floorRow <= 100 &&
    booth.floorColumn >= 1 &&
    booth.floorColumn <= 100;

  return {
    floorRow: validPosition ? booth.floorRow : null,
    floorColumn: validPosition ? booth.floorColumn : null,
    isPositioned: validPosition
  };
};

const buildAttendeeDirectory = async ({
  search = "",
  industry = "",
  expoId = "",
  profileId = null,
  page = 1,
  limit = 24,
  includeProducts = false
}) => {
  // Only published Expos are visible in the directory
  const expoFilter = {
    status: "published"
  };

  if (expoId) {
    expoFilter._id = expoId;
  }

  const publishedExpos = await Expo.find(expoFilter)
    .select("title venue location startDate endDate")
    .sort({ startDate: 1, title: 1 })
    .lean();

  if (publishedExpos.length === 0) {
    return {
      expoNotFound: Boolean(expoId),
      totalExhibitors: 0,
      exhibitors: []
    };
  }

  const publishedExpoIds = publishedExpos.map(
    (expo) => expo._id
  );

  const publishedExpoMap = new Map(
    publishedExpos.map((expo) => [
      String(expo._id),
      expo
    ])
  );

  const approvedApplications = await ExhibitorApplication.find({
    status: "approved",
    expo: {
      $in: publishedExpoIds
    }
  })
    .select("exhibitor expo")
    .lean();

  const approvedExhibitorIds = [
    ...new Set(
      approvedApplications
        .filter((application) => application.exhibitor)
        .map((application) => String(application.exhibitor))
    )
  ];

  if (approvedExhibitorIds.length === 0) {
    return {
      expoNotFound: false,
      totalExhibitors: 0,
      exhibitors: []
    };
  }

  const existingExhibitorIds = await User.distinct(
    "_id",
    {
      _id: {
        $in: approvedExhibitorIds
      },
      role: "exhibitor"
    }
  );

  const profileFilter = {
    user: {
      $in: existingExhibitorIds
    }
  };

  if (search) {
    const safeSearch = escapeRegex(search);

    profileFilter.$or = [
      {
        companyName: {
          $regex: safeSearch,
          $options: "i"
        }
      },
      {
        industry: {
          $regex: safeSearch,
          $options: "i"
        }
      }
    ];
  }

  if (industry) {
    profileFilter.industry = {
      $regex: escapeRegex(industry),
      $options: "i"
    };
  }

  if (profileId) {
    profileFilter._id = profileId;
  }

  const skip = (page - 1) * limit;

  const [totalExhibitors, profiles] = await Promise.all([
    ExhibitorProfile.countDocuments(profileFilter),

    ExhibitorProfile.find(profileFilter)
      .select(
        "user companyName industry description website logo"
      )
      .sort({
        companyName: 1,
        _id: 1
      })
      .skip(skip)
      .limit(limit)
      .lean()
  ]);

  if (profiles.length === 0) {
    return {
      expoNotFound: false,
      totalExhibitors,
      exhibitors: []
    };
  }

  const profileUserIds = profiles.map(
    (profile) => profile.user
  );

  const boothsPromise = Booth.find({
    exhibitor: {
      $in: profileUserIds
    },
    expo: {
      $in: publishedExpoIds
    },
    status: {
      $in: ["reserved", "booked"]
    }
  })
    .select(
      "expo exhibitor boothNumber size status floorRow floorColumn"
    )
    .sort({
      boothNumber: 1
    })
    .lean();

  const productsPromise = includeProducts
    ? Product.find({
        exhibitor: {
          $in: profileUserIds
        },
        status: "active"
      })
        .select(
          "exhibitor name description category price image status"
        )
        .sort({
          name: 1,
          _id: 1
        })
        .lean()
    : Promise.resolve([]);

  const [booths, products] = await Promise.all([
    boothsPromise,
    productsPromise
  ]);

  const applicationsByExhibitor = new Map();

  for (const application of approvedApplications) {
    if (!application.exhibitor || !application.expo) {
      continue;
    }

    const exhibitorId = String(application.exhibitor);
    const applicationExpoId = String(application.expo);

    if (!applicationsByExhibitor.has(exhibitorId)) {
      applicationsByExhibitor.set(exhibitorId, new Set());
    }

    applicationsByExhibitor
      .get(exhibitorId)
      .add(applicationExpoId);
  }

  const boothsByExhibitorExpo = new Map();

  for (const booth of booths) {
    if (!booth.exhibitor || !booth.expo) {
      continue;
    }

    const key = `${booth.exhibitor}:${booth.expo}`;

    if (!boothsByExhibitorExpo.has(key)) {
      boothsByExhibitorExpo.set(key, []);
    }

    boothsByExhibitorExpo.get(key).push({
      _id: booth._id,
      boothNumber: booth.boothNumber,
      size: booth.size,
      status: booth.status,
      ...formatFloorPosition(booth)
    });
  }

  // Match active products with their respective exhibitor
  const productsByExhibitor = new Map();

  for (const product of products) {
    if (!product.exhibitor) {
      continue;
    }

    const exhibitorId = String(product.exhibitor);

    if (!productsByExhibitor.has(exhibitorId)) {
      productsByExhibitor.set(exhibitorId, []);
    }

    productsByExhibitor.get(exhibitorId).push({
      _id: product._id,
      name: product.name,
      description: product.description,
      category: product.category,
      price: product.price,
      image: product.image || "",
      status: product.status
    });
  }

  const exhibitors = profiles.map((profile) => {
    const exhibitorId = String(profile.user);

    const approvedExpoSet =
      applicationsByExhibitor.get(exhibitorId) ||
      new Set();

    const exhibitorExpos = Array.from(approvedExpoSet)
      .map((approvedExpoId) => {
        const expo =
          publishedExpoMap.get(approvedExpoId);

        if (!expo) {
          return null;
        }

        const boothKey =
          `${exhibitorId}:${approvedExpoId}`;

        const assignedBooths =
          boothsByExhibitorExpo.get(boothKey) || [];

        return {
          _id: expo._id,
          title: expo.title,
          venue: expo.venue,
          location: expo.location,
          startDate: expo.startDate,
          endDate: expo.endDate,
          booths: assignedBooths
        };
      })
      .filter(Boolean)
      .sort(
        (first, second) =>
          new Date(first.startDate).getTime() -
          new Date(second.startDate).getTime()
      );

    const result = {
      _id: profile._id,
      companyName: profile.companyName,
      industry: profile.industry,
      description: profile.description,
      website: profile.website || "",
      logo: profile.logo || "",
      totalExpos: exhibitorExpos.length,
      totalBooths: exhibitorExpos.reduce(
        (total, expo) => total + expo.booths.length,
        0
      ),
      expos: exhibitorExpos
    };

    if (includeProducts) {
      const activeProducts =
        productsByExhibitor.get(exhibitorId) || [];

      result.totalProducts = activeProducts.length;
      result.products = activeProducts;
    }

    return result;
  });

  return {
    expoNotFound: false,
    totalExhibitors,
    exhibitors
  };
};

const getAttendeeExhibitorDirectory = async (req, res) => {
  try {
    const {
      search = "",
      industry = "",
      expo = "",
      page = "1",
      limit = "24"
    } = req.query;

    // Reject invalid query parameter types
    if (
      typeof search !== "string" ||
      typeof industry !== "string" ||
      typeof expo !== "string" ||
      typeof page !== "string" ||
      typeof limit !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid directory query parameters"
      });
    }

    const searchValue = search.trim();
    const industryValue = industry.trim();
    const expoId = expo.trim();

    // Limit search text length
    if (
      searchValue.length > 100 ||
      industryValue.length > 100
    ) {
      return res.status(400).json({
        message:
          "Search and industry must not exceed 100 characters"
      });
    }

    // Validate Expo ID
    if (expoId && !isValidObjectId(expoId)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    // Validate pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit) ||
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters"
      });
    }

    const result = await buildAttendeeDirectory({
      search: searchValue,
      industry: industryValue,
      expoId,
      page: pageNumber,
      limit: limitNumber
    });

    if (result.expoNotFound) {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    res.status(200).json({
      message: "Exhibitor directory fetched successfully",
      totalExhibitors: result.totalExhibitors,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(
        result.totalExhibitors / limitNumber
      ),
      exhibitors: result.exhibitors
    });
  } catch (error) {
    console.error(
      "Attendee exhibitor directory error:",
      error
    );

    res.status(500).json({
      message: "Unable to fetch exhibitor directory"
    });
  }
};

const getAttendeeExhibitorDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { expo = "" } = req.query;

    // Validate exhibitor profile ID
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid Exhibitor Profile ID"
      });
    }

    // Validate optional Expo filter
    if (typeof expo !== "string") {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const expoId = expo.trim();

    if (expoId && !isValidObjectId(expoId)) {
      return res.status(400).json({
        message: "Invalid Expo ID"
      });
    }

    const result = await buildAttendeeDirectory({
      expoId,
      profileId: id,
      page: 1,
      limit: 1,
      includeProducts: true
    });

    if (result.expoNotFound) {
      return res.status(404).json({
        message: "Published Expo not found"
      });
    }

    if (result.exhibitors.length === 0) {
      return res.status(404).json({
        message: "Exhibitor not found in the directory"
      });
    }

    res.status(200).json({
      message: "Exhibitor details fetched successfully",
      exhibitor: result.exhibitors[0]
    });
  } catch (error) {
    console.error(
      "Attendee exhibitor details error:",
      error
    );

    res.status(500).json({
      message: "Unable to fetch exhibitor details"
    });
  }
};

module.exports = {
  createProfile,
  getMyProfile,
  updateProfile,
  deleteProfile,
  searchExhibitors,
  getAllExhibitors,
  getAttendeeExhibitorDirectory,
  getAttendeeExhibitorDetails
};