import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import * as authRepository from '../repositories/authRepository.js';
import { AppError } from '../utils/AppError.js';

export async function login({ email, password }) {
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!normalizedEmail || !rawPassword) {
    throw new AppError('Email dan password wajib diisi', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const user = await authRepository.findUserByEmail(normalizedEmail);
  if (!user || !user.isActive) {
    throw new AppError('Email atau password tidak valid', {
      statusCode: 401,
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  const isPasswordMatch = await bcrypt.compare(rawPassword, user.passwordHash);
  if (!isPasswordMatch) {
    throw new AppError('Email atau password tidak valid', {
      statusCode: 401,
      errorCode: 'INVALID_CREDENTIALS',
    });
  }

  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    fullName: user.fullName,
    avatarInitials: user.avatarInitials,
  };

  const token = jwt.sign(payload, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });

  return {
    token,
    tokenType: 'Bearer',
    expiresIn: env.jwt.expiresIn,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarInitials: user.avatarInitials,
    },
  };
}

export async function getProfile(userId) {
  const user = await authRepository.findUserById(userId);
  if (!user || !user.isActive) {
    throw new AppError('Pengguna tidak ditemukan atau tidak aktif', {
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
    });
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarInitials: user.avatarInitials,
  };
}
