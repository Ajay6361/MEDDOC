import { httpError } from '../utils/httpError.js';

// Validates req.body, req.query or req.params with a zod schema and replaces them with the parsed result.
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(httpError(400, 'Some details are invalid', details));
  }
  req[source] = result.data;
  next();
};
