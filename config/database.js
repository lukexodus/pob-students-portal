const { MongoClient } = require('mongodb');

require('dotenv').config();

const client = new MongoClient(process.env.DB_STRING, { family: 4 });
const dbName = "pob_students_portal";

if (process.env.NODE_ENV === 'production') {

}

async function main() {
    // Use connect method to connect to the server
    await client.connect();
    console.log('Connected successfully to server');
    // const db = client.db(dbName);
    // const collection = db.collection('documents');
  }
  
  main()
    .then(console.log)
    .catch(console.error)
    .finally(() => client.close());