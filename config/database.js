const { MongoClient } = require('mongodb');

require('dotenv').config();

const client = new MongoClient(process.env.DB_STRING, { useNewUrlParser: true });
const dbName = "pobStudentsPortal";

// if (process.env.NODE_ENV === 'development') {

// }

async function connectToDB() {
    await client.connect();
    console.log('Connected successfully to database');
    return client.db(dbName);
}

module.exports = { connectToDB };
  
// main()
// .then(console.log)
// .catch(console.error);
// .finally(() => client.close());