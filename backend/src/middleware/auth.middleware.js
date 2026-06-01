import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized – no token provided",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    if (!decoded) {
      return res.status(401).json({
        message: "Unauthorized – invalid token",
      });
    }

    // Load the user from PostgreSQL (password excluded)
    const user = await User.findById(decoded.userId, { excludePassword: true });
    if (!user) {
      return res.status(401).json({
        message: "Unauthorized – user not found",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.log("Error in protectRoute middleware:", error.message);
    res.status(401).json({
      success: false,
      message: "Unauthorized – token verification failed",
    });
  }
};
