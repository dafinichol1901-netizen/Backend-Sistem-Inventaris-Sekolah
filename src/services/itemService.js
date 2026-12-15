const Item = require('../models/Item');
const Category = require('../models/Category');
const AppError = require('../utils/AppError');
const recordActivity = require('../utils/recordActivity');

const sortFields = {
  name: 'name',
  stock: 'stock',
  createdAt: 'created_at',
};

const regexSpecialCharacters = new Set(['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\']);

function escapeRegex(value) {
  return [...value].map((character) => (
    regexSpecialCharacters.has(character) ? '\\' + character : character
  )).join('');
}

function getSort(sortValue) {
  const value = sortValue || '-createdAt';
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

async function ensureActiveCategory(categoryId) {
  const category = await Category.exists({ _id: categoryId, archived: false });
  if (!category) {
    throw new AppError('Kategori tidak ditemukan atau sudah diarsipkan.', 404, 'CATEGORY_NOT_FOUND');
  }
}

async function listItems(query) {
  const pageValue = Number.parseInt(query.page, 10);
  const limitValue = Number.parseInt(query.limit, 10);
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const limit = Number.isInteger(limitValue) && limitValue > 0 ? Math.min(limitValue, 100) : 10;
  const filter = { archived: false };

  if (query.category) filter.category = query.category;
  if (query.condition) filter.condition = query.condition;

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate({ path: 'category', select: 'name description', match: { archived: false } })
      .sort(getSort(query.sort))
      .skip((page - 1) * limit)
      .limit(limit),
    Item.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

async function getItemById(id) {
  const item = await Item.findOne({ _id: id, archived: false })
    .populate({ path: 'category', select: 'name description', match: { archived: false } });

  if (!item) throw new AppError('Barang tidak ditemukan.', 404, 'ITEM_NOT_FOUND');
  return item;
}

async function createItem(data, user) {
  await ensureActiveCategory(data.category);

  const item = await Item.create({
    name: data.name,
    description: data.description,
    stock: data.stock,
    condition: data.condition,
    imageUrl: data.imageUrl,
    category: data.category,
    created_by: getActorId(user),
    updated_by: getActorId(user),
  });

  await item.populate({ path: 'category', select: 'name description' });

  await recordActivity({
    userId: user?._id,
    activityType: 'item_created',
    description: 'Admin menambahkan barang "' + item.name + '".',
    source: 'admin',
    metadata: { itemId: item._id.toString(), categoryId: data.category.toString() },
  });

  return item;
}

async function updateItem(id, data, user) {
  await ensureActiveCategory(data.category);

  const updates = {
    name: data.name,
    description: data.description,
    stock: data.stock,
    category: data.category,
    updated_by: getActorId(user),
  };

  if (data.condition !== undefined) updates.condition = data.condition;
  if (data.imageUrl !== undefined) updates.imageUrl = data.imageUrl;

  const item = await Item.findOneAndUpdate(
    { _id: id, archived: false },
    { $set: updates },
    { returnDocument: 'after', runValidators: true },
  ).populate({ path: 'category', select: 'name description' });

  if (!item) throw new AppError('Barang tidak ditemukan.', 404, 'ITEM_NOT_FOUND');

  await recordActivity({
    userId: user?._id,
    activityType: 'item_updated',
    description: 'Admin memperbarui barang "' + item.name + '".',
    source: 'admin',
    metadata: {
      itemId: item._id.toString(),
      changedFields: Object.keys(updates).filter((field) => field !== 'updated_by'),
    },
  });

  return item;
}

async function archiveItem(id, user) {
  const item = await Item.findOneAndUpdate(
    { _id: id, archived: false },
    { $set: { archived: true, updated_by: getActorId(user) } },
    { returnDocument: 'after', runValidators: true },
  );

  if (!item) throw new AppError('Barang tidak ditemukan.', 404, 'ITEM_NOT_FOUND');

  await recordActivity({
    userId: user?._id,
    activityType: 'item_archived',
    description: 'Admin mengarsipkan barang "' + item.name + '".',
    source: 'admin',
    metadata: { itemId: item._id.toString() },
  });

  return item;
}

module.exports = { listItems, getItemById, createItem, updateItem, archiveItem };
