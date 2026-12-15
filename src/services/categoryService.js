const Category = require('../models/Category');
const Item = require('../models/Item');
const AppError = require('../utils/AppError');

const sortFields = {
  name: 'name',
  createdAt: 'created_at',
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSort(sortValue) {
  const value = sortValue || 'name';
  const descending = value.startsWith('-');
  const fieldName = descending ? value.slice(1) : value;
  const field = sortFields[fieldName];

  if (!field) {
    throw new AppError('Parameter sort tidak valid.', 400, 'INVALID_SORT');
  }

  return { [field]: descending ? -1 : 1, _id: 1 };
}

function getActorId(user) {
  return user?._id ? user._id.toString() : 'system';
}

function handleDuplicateName(error) {
  if (error?.code === 11000 && error.keyPattern?.name) {
    throw new AppError('Nama kategori sudah digunakan.', 409, 'CATEGORY_NAME_EXISTS');
  }
  throw error;
}

async function ensureUniqueName(name, excludeId) {
  const filter = { name: name.trim() };
  if (excludeId) filter._id = { $ne: excludeId };

  if (await Category.exists(filter)) {
    throw new AppError('Nama kategori sudah digunakan.', 409, 'CATEGORY_NAME_EXISTS');
  }
}

async function listCategories(query) {
  const pageValue = Number.parseInt(query.page, 10);
  const limitValue = Number.parseInt(query.limit, 10);
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const limit = Number.isInteger(limitValue) && limitValue > 0 ? Math.min(limitValue, 100) : 10;
  const filter = { archived: false };
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';

  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const [categories, total] = await Promise.all([
    Category.find(filter)
      .sort(getSort(query.sort))
      .skip((page - 1) * limit)
      .limit(limit),
    Category.countDocuments(filter),
  ]);

  return {
    categories,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function getCategoryById(id) {
  const category = await Category.findOne({ _id: id, archived: false });
  if (!category) throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
  return category;
}

async function createCategory(data, user) {
  await ensureUniqueName(data.name);

  try {
    return await Category.create({
      name: data.name,
      description: data.description,
      created_by: getActorId(user),
      updated_by: getActorId(user),
    });
  } catch (error) {
    handleDuplicateName(error);
  }
}

async function updateCategory(id, data, user) {
  await ensureUniqueName(data.name, id);

  try {
    const category = await Category.findOneAndUpdate(
      { _id: id, archived: false },
      {
        $set: {
          name: data.name,
          description: data.description,
          updated_by: getActorId(user),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!category) throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');
    return category;
  } catch (error) {
    handleDuplicateName(error);
  }
}

async function archiveCategory(id, user) {
  const category = await Category.findOne({ _id: id, archived: false });
  if (!category) throw new AppError('Kategori tidak ditemukan.', 404, 'CATEGORY_NOT_FOUND');

  const hasActiveItems = await Item.exists({ category: id, archived: false });
  if (hasActiveItems) {
    throw new AppError(
      'Kategori masih dipakai barang aktif. Arsipkan atau pindahkan barang tersebut terlebih dahulu.',
      409,
      'CATEGORY_IN_USE',
    );
  }

  category.archived = true;
  category.updated_by = getActorId(user);
  await category.save();
  return category;
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  archiveCategory,
};
