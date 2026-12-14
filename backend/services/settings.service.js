const SystemSetting = require('../models/SystemSetting');

const cache = {};

/**
 * Loads all settings from MongoDB into the local memory cache.
 */
async function loadAll() {
  try {
    const settings = await SystemSetting.find({});
    for (const setting of settings) {
      cache[setting.key] = setting.value;
    }
    console.log('⚡ System settings hot-loaded successfully into memory cache.');
  } catch (err) {
    console.error('Failed to load system settings into cache:', err);
  }
}

/**
 * Gets a setting from cache. If not cached, returns the defaultValue.
 * @param {string} key 
 * @param {*} defaultValue 
 */
function getSetting(key, defaultValue) {
  if (Object.prototype.hasOwnProperty.call(cache, key)) {
    return cache[key];
  }
  return defaultValue;
}

/**
 * Updates or creates a setting, persisting to database and hot-reloading the memory cache.
 * @param {string} key 
 * @param {*} value 
 * @param {string} [description] 
 */
async function setSetting(key, value, description) {
  try {
    const setting = await SystemSetting.findOneAndUpdate(
      { key },
      { key, value, description },
      { upsert: true, new: true }
    );
    cache[key] = setting.value;
    return setting;
  } catch (err) {
    console.error(`Failed to set system setting "${key}":`, err);
    throw err;
  }
}

/**
 * Seeds default AI role limits if they do not already exist in the database.
 */
async function seedDefaults() {
  try {
    const defaults = [
      { key: 'ai_limit_admin', value: 100, description: 'Daily AI request token limit for Administrators' },
      { key: 'ai_limit_instructor', value: 20, description: 'Daily AI request token limit for Instructors/Teachers' },
      { key: 'ai_limit_employee', value: 5, description: 'Daily AI request token limit for standard Employees/Students' }
    ];

    for (const item of defaults) {
      const exists = await SystemSetting.findOne({ key: item.key });
      if (!exists) {
        await SystemSetting.create(item);
        console.log(`🌱 Seeded default system setting: ${item.key} = ${item.value}`);
      }
    }

    // After seeding, perform full hot-load
    await loadAll();
  } catch (err) {
    console.error('Failed to seed default system settings:', err);
  }
}

module.exports = {
  loadAll,
  getSetting,
  setSetting,
  seedDefaults
};
