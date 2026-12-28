'use strict';

const Sequelize = require('sequelize');
const env = process.env.NODE_ENV || 'development';
const config = require('../config/config.js')[env];
const db = {};

const sequelize = config.url
  ? new Sequelize(config.url, config)
  : new Sequelize(config.database, config.username, config.password, config);

// Di-require satu per satu (bukan fs.readdirSync) agar semua model ikut ter-bundle di Vercel.
// Model baru harus ditambahkan di sini.
[
  require('./booking'),
  require('./category'),
  require('./equipment'),
  require('./refreshToken'),
  require('./review'),
  require('./user')
].forEach(define => {
  const model = define(sequelize, Sequelize.DataTypes);
  db[model.name] = model;
});

Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
