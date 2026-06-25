const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'mysql',
      logging: false,
    })
  : new Sequelize('blinkit', 'root', 'root', {
      host: 'localhost',
      dialect: 'mysql',
      logging: false,
    });

const initialize = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection successful');

    const modelsDir = path.join(__dirname, '..', 'Models');
    fs.readdirSync(modelsDir).forEach((file) => {
      if (file.endsWith('.js')) {
        require(path.join(modelsDir, file));
      }
    });

    await sequelize.sync({ alter: true });
    console.log('Database synced successfully');
  } catch (error) {
    console.error('Unable to connect to or sync the database', error);
    throw error;
  }
};

module.exports = {
  sequelize,
  initialize,
};
