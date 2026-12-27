const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: '0097_CekFakta_API',
    version: '1.0.0',
    description: 'REST API CekFakta (JWT Auth, RBAC, Categories, Claims & Multer Upload)',
  },
  servers: [
    { url: 'https://0097-cek-fakta-pws.vercel.app', description: 'Production (Vercel)' },
    { url: 'http://localhost:3000', description: 'Local Development' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { 200: { description: 'OK' } } },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register user baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Rayhan User' },
                  email: { type: 'string', example: 'rayhan.test@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Registrasi berhasil' }, 409: { description: 'Email sudah terdaftar' } },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Login & ambil JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'rayhan.test@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Login berhasil' }, 401: { description: 'Kredensial salah' } },
      },
    },
    '/api/auth/refresh': {
      post: {
        summary: 'Refresh access token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { refresh_token: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: { description: 'Token diperbarui' }, 401: { description: 'Token tidak valid' } },
      },
    },
    '/api/auth/me': {
      get: {
        summary: 'Profil user aktif',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/api/categories': {
      get: { summary: 'Daftar kategori berita', responses: { 200: { description: 'OK' } } },
      post: {
        summary: 'Tambah kategori (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Kesehatan' },
                  description: { type: 'string', example: 'Klaim medis & obat' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Dibuat' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/claims': {
      get: {
        summary: 'Daftar klaim (filter status, categoryId & q)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { in: 'query', name: 'status', schema: { type: 'string', enum: ['BELUM_TERVERIFIKASI', 'FAKTA', 'HOAKS', 'DISINFORMASI'] } },
          { in: 'query', name: 'categoryId', schema: { type: 'integer' } },
          { in: 'query', name: 'q', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        summary: 'Ajukan klaim + upload screenshot',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['title', 'claimText', 'categoryId'],
                properties: {
                  title: { type: 'string' },
                  claimText: { type: 'string' },
                  sourceUrl: { type: 'string' },
                  categoryId: { type: 'integer', example: 1 },
                  screenshot: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Klaim diajukan' }, 400: { description: 'Validasi gagal' } },
      },
    },
    '/api/claims/mine': {
      get: {
        summary: 'Daftar klaim milik user login',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OK' } },
      },
    },
    '/api/claims/{id}': {
      get: {
        summary: 'Detail klaim berdasarkan ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'OK' }, 404: { description: 'Tidak ditemukan' } },
      },
    },
    '/api/claims/{id}/status': {
      patch: {
        summary: 'Update status & hasil verifikasi (ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['BELUM_TERVERIFIKASI', 'FAKTA', 'HOAKS', 'DISINFORMASI'] },
                  verdict: { type: 'string', example: 'HOAKS' },
                  confidenceScore: { type: 'number', minimum: 0, maximum: 1, example: 0.94 },
                  explanation: { type: 'string' },
                  references: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Diperbarui' }, 403: { description: 'Forbidden' }, 404: { description: 'Tidak ditemukan' } },
      },
    },
  },
};

module.exports = swaggerSpec;