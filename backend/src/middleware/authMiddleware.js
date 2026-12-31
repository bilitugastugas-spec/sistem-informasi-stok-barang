import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/**
 * Verifies Bearer JWT token and attaches normalized user claims to req.user.
 */
export function authenticateToken(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Token autentikasi tidak ditemukan', {
        statusCode: 401,
        errorCode: 'UNAUTHORIZED',
      })
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(
      new AppError('Token autentikasi tidak valid', {
        statusCode: 401,
        errorCode: 'UNAUTHORIZED',
      })
    );
  }

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      fullName: decoded.fullName,
      avatarInitials: decoded.avatarInitials,
    };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Sesi login telah berakhir, silakan login kembali'
        : 'Token autentikasi tidak valid';
    return next(
      new AppError(message, {
        statusCode: 401,
        errorCode: 'INVALID_TOKEN',
      })
    );
  }
}

/**
 * Restricts route access to users whose role is in allowedRoles.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Anda tidak memiliki izin untuk mengakses fitur ini', {
          statusCode: 403,
          errorCode: 'FORBIDDEN',
        })
      );
    }
    return next();
  };
}
