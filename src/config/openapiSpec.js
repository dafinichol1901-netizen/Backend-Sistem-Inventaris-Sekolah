const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Sistem Inventaris Sekolah API',
    version: '1.0.0',
    description: [
      'Dokumentasi interaktif untuk endpoint backend inventaris sekolah.',
      '',
      'Gunakan Authorize untuk memasukkan JWT Bearer pada endpoint yang memerlukannya. Endpoint callback memakai API Key pada header x-api-key.',
      '',
      'Dokumentasi ini mengikuti route yang saat ini aktif. Endpoint profil (/api/auth/me) belum tersedia pada aplikasi.',
    ].join('\n'),
  },
  servers: [{ url: 'http://localhost:3000', description: 'Server lokal' }],
  tags: [
    { name: 'Auth', description: 'Registrasi dan login pengguna.' },
    { name: 'Categories', description: 'Manajemen kategori barang. Semua endpoint kategori memerlukan role admin.' },
    { name: 'Items', description: 'Daftar barang dapat dibaca publik; perubahan data memerlukan role admin.' },
    { name: 'Loans', description: 'Pengajuan peminjaman user dan proses persetujuan serta penyerahan oleh admin.' },
    { name: 'Returns', description: 'Pengajuan dan verifikasi pengembalian. Pengajuan membutuhkan loan aktif.' },
    { name: 'Activity Logs', description: 'Riwayat aktivitas user dan daftar log untuk admin.' },
    { name: 'External Callback', description: 'Pencatatan aktivitas dari sistem eksternal dengan API Key.' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan accessToken hasil login. Swagger akan mengirimkannya sebagai Authorization: Bearer <token>.',
      },
      externalApiKey: {
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
        description: 'API Key sistem eksternal dari konfigurasi EXTERNAL_API_KEY.',
      },
    },
    schemas: {
      PublicUser: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '65b7c91f2a1b123456789abc' },
          name: { type: 'string', example: 'Dafi' },
          email: { type: 'string', format: 'email', example: 'user@example.com' },
          role: { type: 'string', enum: ['user', 'admin'], example: 'user' },
        },
      },
      AuthData: {
        type: 'object',
        properties: {
          user: { $ref: '#/components/schemas/PublicUser' },
          accessToken: { type: 'string', description: 'JWT untuk request terautentikasi.' },
          tokenType: { type: 'string', example: 'Bearer' },
          expiresIn: { type: 'string', example: '1h' },
        },
      },
      CategoryInput: {
        type: 'object',
        required: ['name', 'description'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 100, example: 'Elektronik' },
          description: { type: 'string', maxLength: 500, example: 'Peralatan elektronik sekolah' },
        },
      },
      Category: {
        allOf: [
          { $ref: '#/components/schemas/CategoryInput' },
          {
            type: 'object',
            properties: {
              _id: { type: 'string', example: '65b7c91f2a1b123456789abc' },
              created_by: { type: 'string' },
              updated_by: { type: 'string' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' },
              archived: { type: 'boolean', example: false },
            },
          },
        ],
      },
      ItemInput: {
        type: 'object',
        required: ['name', 'description', 'stock', 'category'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 150, example: 'Laptop Laboratorium' },
          description: { type: 'string', minLength: 1, maxLength: 1000, example: 'Laptop untuk kegiatan belajar.' },
          stock: { type: 'integer', minimum: 0, example: 10 },
          condition: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'], default: 'good' },
          imageUrl: { type: 'string', format: 'uri', nullable: true, example: 'https://example.com/laptop.jpg' },
          category: { type: 'string', description: 'ID MongoDB kategori.', example: '65b7c91f2a1b123456789abc' },
        },
      },
      Item: {
        allOf: [
          { $ref: '#/components/schemas/ItemInput' },
          {
            type: 'object',
            properties: {
              _id: { type: 'string', example: '65b7c91f2a1b123456789abd' },
              created_by: { type: 'string' },
              updated_by: { type: 'string' },
              created_at: { type: 'string', format: 'date-time' },
              updated_at: { type: 'string', format: 'date-time' },
              archived: { type: 'boolean', example: false },
            },
          },
        ],
      },
      ReturnInput: {
        type: 'object',
        required: ['loanId'],
        properties: {
          loanId: { type: 'string', description: 'ID loan berstatus borrowed atau overdue.', example: '65b7c91f2a1b123456789abe' },
          notes: { type: 'string', maxLength: 500, example: 'Barang dikembalikan dalam kondisi baik.' },
        },
      },
      LoanInput: {
        type: 'object',
        required: ['itemId', 'quantity'],
        properties: {
          itemId: { type: 'string', description: 'ID barang aktif yang diminta.', example: '65b7c91f2a1b123456789abd' },
          quantity: { type: 'integer', minimum: 1, example: 1 },
        },
      },
      LoanStatusInput: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['approved', 'borrowed', 'rejected'] },
          dueDate: { type: 'string', format: 'date-time', description: 'Opsional saat status borrowed; default 7 hari dari waktu penyerahan.' },
        },
      },
      ReturnReviewInput: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['verified', 'rejected'], default: 'verified' },
        },
      },
      ExternalActivityInput: {
        type: 'object',
        required: ['userId', 'activityType', 'description'],
        properties: {
          userId: { type: 'string', description: 'ID user yang terkait dengan aktivitas.', example: '65b7c91f2a1b123456789abc' },
          activityType: { type: 'string', minLength: 2, maxLength: 100, example: 'external_notification' },
          description: { type: 'string', minLength: 1, maxLength: 1000, example: 'Notifikasi pengingat pengembalian barang.' },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'error' },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Validasi input gagal.' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'email' },
                message: { type: 'string', example: 'Email harus valid.' },
              },
            },
          },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 25 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
    },
    responses: {
      ValidationError: {
        description: 'Input tidak lolos validasi.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      Unauthorized: {
        description: 'Token atau API Key tidak ada atau tidak valid.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      Forbidden: {
        description: 'Role tidak memiliki izin atau API Key tidak valid.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      NotFound: {
        description: 'Resource tidak ditemukan.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      Conflict: {
        description: 'Konflik dengan kondisi data saat ini.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
      ServerError: {
        description: 'Terjadi kesalahan pada server.',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
      },
    },
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi user baru',
        description: 'Akun yang dibuat memiliki role user.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object', required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 100, example: 'Dafi' },
                  email: { type: 'string', format: 'email', example: 'user@example.com' },
                  password: { type: 'string', minLength: 8, maxLength: 72, format: 'password', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User berhasil dibuat; response berisi user dan access token.' },
          400: { $ref: '#/components/responses/ValidationError' },
          409: { description: 'Email sudah terdaftar.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
          500: { $ref: '#/components/responses/ServerError' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login user atau admin',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email', example: 'user@example.com' }, password: { type: 'string', format: 'password', example: 'Password123!' } } } } },
        },
        responses: {
          200: { description: 'Login berhasil dan access token diterbitkan.' },
          400: { $ref: '#/components/responses/ValidationError' },
          401: { description: 'Email atau password salah.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } },
          500: { $ref: '#/components/responses/ServerError' },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'], summary: 'Daftar kategori', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          { name: 'sort', in: 'query', schema: { type: 'string' }, description: 'Urutan daftar sesuai opsi sort yang didukung service.' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Daftar kategori dan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
      post: {
        tags: ['Categories'], summary: 'Buat kategori', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } } },
        responses: { 201: { description: 'Kategori dibuat.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/categories/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, description: 'ID MongoDB kategori.' }],
      get: {
        tags: ['Categories'], summary: 'Detail kategori', security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Detail kategori.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
      put: {
        tags: ['Categories'], summary: 'Perbarui kategori', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CategoryInput' } } } },
        responses: { 200: { description: 'Kategori diperbarui.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
      delete: {
        tags: ['Categories'], summary: 'Arsipkan kategori', description: 'Soft delete. Kategori yang masih dipakai barang aktif tidak dapat diarsipkan.', security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Kategori diarsipkan.' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/items': {
      get: {
        tags: ['Items'], summary: 'Daftar, cari, filter, urutkan, dan paginasi barang',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 }, description: 'Cari pada nama atau deskripsi barang.' },
          { name: 'category', in: 'query', schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, description: 'Filter berdasarkan ID kategori.' },
          { name: 'condition', in: 'query', schema: { type: 'string', enum: ['good', 'minor_damage', 'major_damage'] } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['name', '-name', 'stock', '-stock', 'createdAt', '-createdAt'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Daftar barang dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' } },
      },
      post: {
        tags: ['Items'], summary: 'Buat barang', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ItemInput' } } } },
        responses: { 201: { description: 'Barang dibuat.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
    },
    '/api/items/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' }, description: 'ID MongoDB barang.' }],
      get: { tags: ['Items'], summary: 'Detail barang', responses: { 200: { description: 'Detail barang.' }, 400: { $ref: '#/components/responses/ValidationError' }, 404: { $ref: '#/components/responses/NotFound' } } },
      put: {
        tags: ['Items'], summary: 'Perbarui barang', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ItemInput' } } } },
        responses: { 200: { description: 'Barang diperbarui.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
      delete: {
        tags: ['Items'], summary: 'Arsipkan barang', security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Barang diarsipkan.' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
    },
    '/api/loans': {
      get: {
        tags: ['Loans'], summary: 'Daftar semua peminjaman (admin)', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Daftar peminjaman dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
      post: {
        tags: ['Loans'], summary: 'Ajukan peminjaman barang (user)', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoanInput' } } } },
        responses: { 201: { description: 'Pengajuan dibuat dengan status pending.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/loans/my': {
      get: {
        tags: ['Loans'], summary: 'Riwayat peminjaman milik user', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'approved', 'borrowed', 'returned', 'rejected', 'overdue'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Riwayat peminjaman dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
    },
    '/api/loans/my/{id}': {
      get: {
        tags: ['Loans'], summary: 'Detail peminjaman milik user', security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } }],
        responses: { 200: { description: 'Detail peminjaman milik user yang sedang login.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
    },
    '/api/loans/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } }],
      get: {
        tags: ['Loans'], summary: 'Detail peminjaman (admin)', security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Detail peminjaman.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' } },
      },
    },
    '/api/loans/{id}/status': {
      patch: {
        tags: ['Loans'], summary: 'Setujui/tolak pengajuan atau catat penyerahan (admin)',
        description: 'Transisi valid: pending ke approved/rejected; approved ke borrowed/rejected. Persetujuan mengurangi stok. Penolakan setelah persetujuan mengembalikan stok. Status borrowed membuat dueDate default 7 hari ke depan.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoanStatusInput' } } } },
        responses: { 200: { description: 'Status peminjaman diperbarui.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/returns': {
      get: {
        tags: ['Returns'], summary: 'Daftar semua pengembalian (admin)', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Daftar pengembalian dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
      post: {
        tags: ['Returns'], summary: 'Ajukan pengembalian (user)', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReturnInput' } } } },
        responses: { 201: { description: 'Pengajuan pengembalian dibuat dengan status pending.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/returns/my': {
      get: {
        tags: ['Returns'], summary: 'Riwayat pengembalian milik user', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Riwayat pengembalian dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
    },
    '/api/returns/{id}/verify': {
      patch: {
        tags: ['Returns'], summary: 'Verifikasi atau tolak pengembalian (admin)', security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } }],
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/ReturnReviewInput' } } } },
        responses: { 200: { description: 'Pengembalian diverifikasi atau ditolak.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 409: { $ref: '#/components/responses/Conflict' } },
      },
    },
    '/api/activity-logs/my': {
      get: {
        tags: ['Activity Logs'], summary: 'Riwayat aktivitas milik user', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'activityType', in: 'query', schema: { type: 'string', minLength: 2, maxLength: 100 } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' }, example: '2026-01-01T00:00:00Z' },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' }, example: '2026-12-31T23:59:59Z' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Log aktivitas milik user dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
    },
    '/api/activity-logs': {
      get: {
        tags: ['Activity Logs'], summary: 'Daftar seluruh log aktivitas (admin)', security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'activityType', in: 'query', schema: { type: 'string', minLength: 2, maxLength: 100 } },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date-time' }, example: '2026-01-01T00:00:00Z' },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date-time' }, example: '2026-12-31T23:59:59Z' },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
        ],
        responses: { 200: { description: 'Log aktivitas dengan metadata pagination.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' } },
      },
    },
    '/api/external/activity': {
      post: {
        tags: ['External Callback'], summary: 'Catat aktivitas dari sistem eksternal', security: [{ externalApiKey: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ExternalActivityInput' } } } },
        responses: { 201: { description: 'Aktivitas berhasil dicatat.' }, 400: { $ref: '#/components/responses/ValidationError' }, 401: { $ref: '#/components/responses/Unauthorized' }, 403: { $ref: '#/components/responses/Forbidden' }, 404: { $ref: '#/components/responses/NotFound' }, 500: { $ref: '#/components/responses/ServerError' } },
      },
    },
  },
};

module.exports = openApiSpec;
