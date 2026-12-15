class AppError extends Error {
  constructor(message, statusCode, code = 'REQUEST_ERROR') {
    super(message);

    if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
      throw new RangeError('AppError membutuhkan HTTP status code antara 400 dan 599.');
    }

    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace?.(this, this.constructor);
  }
}

module.exports = AppError;
