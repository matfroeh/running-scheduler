import ErrorResponse from "../utils/ErrorResponse.js";

// Validates (and converts) req.body or another part of the request
const validateJOI = (schema, part = "body") => (req, res, next) => {
  const { error, value } = schema.validate(req[part]);
  if (error) return next(new ErrorResponse(error.message, 400));
  req[part] = value;
  next();
};

export default validateJOI;
