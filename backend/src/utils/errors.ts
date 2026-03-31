export class AppError extends Error {
  constructor(public statusCode: number, public message: string) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Ungültige Anfrage') {
    super(400, message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Nicht autorisiert') {
    super(401, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Verboten') {
    super(403, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Nicht gefunden') {
    super(404, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Konflikt') {
    super(409, message);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validierungsfehler') {
    super(422, message);
  }
}

