// Role-based middleware
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.role) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Role not found.'
            });
        }

        const allowedRoles = Array.isArray(roles) ? roles : [roles];
        
        if (!allowedRoles.includes(req.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role: ${allowedRoles.join(' or ')}`
            });
        }

        next();
    };
};

module.exports = { requireRole };

