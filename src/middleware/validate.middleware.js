import AppError from "../utils/AppError.js";

const validate = (schema) => (req, res, next) => {
    try {
        schema.parse({
            body: req.body,
            query: req.query,
            params: req.params,
        });
        next();
    } catch (e) {
        if (e.errors) {
            const message = e.errors.map((error) => `${error.path.join(".")}: ${error.message}`).join(", ");
            return next(new AppError(message, 400));
        }
        return next(e);
    }
};

export default validate;
