import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether Authorization header exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authorization token is required"
            });
        }

        const token = authHeader.split(" ")[1];

        // Check JWT configuration
        const secret = process.env.JWT_SECRET;

        if (!secret) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                success: false,
                message: "Authentication configuration error"
            });
        }

        // Verify JWT
        const decoded = jwt.verify(token, secret, {
            algorithms: ["HS256"]
        });

        // Validate user ID in token
        if (
            typeof decoded !== "object" ||
            typeof decoded.userId !== "string" ||
            !decoded.userId
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        // Attach authenticated user information
        req.user = {
            id: decoded.userId
        };

        next();
    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token"
            });
        }

        console.error("Authentication middleware error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
};

export default authMiddleware;