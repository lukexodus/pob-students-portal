const { MongoClient } = require('mongodb');

require('dotenv').config();

const dbName = "pobStudentsPortal";

let client;

// if (process.env.NODE_ENV === 'development') {

// }

async function connectToDB() {
    if (!client) {
        client = await MongoClient.connect(process.env.DB_STRING, { useNewUrlParser: true, useUnifiedTopology: true, });
        console.log('Connected successfully to database');
    }

    // const adminDb = client.db('admin');
    // const result = await adminDb.command({ currentOp: 1, $all: true });
    // const clientCount = result.inprog.filter(op => op.client).length;
    // console.log(`Number of running clients: ${clientCount}`);

    return client.db(dbName);
}

module.exports = { connectToDB };
  
// main()
// .then(console.log)
// .catch(console.error);
// .finally(() => client.close());