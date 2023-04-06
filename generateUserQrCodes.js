const { connectToDB } = require("./config/database");
const qr = require("qr-image");
const fs = require("fs");
const path = require("path");

const generateUserQrCodes = async () => {
  const db = await connectToDB();
  const usersCollection = db.collection("users");
  const usersDocs = await usersCollection
    .find({}, { projection: { _id: 1 } })
    .toArray();
  for (let userDoc of usersDocs) {
    const qrSvg = qr.image(String(userDoc._id), { type: "svg" });
    qrSvg.pipe(
      fs.createWriteStream(
        path.resolve(`./client/public/user/qrcodes/${String(userDoc._id)}.svg`)
      )
    );
  }
};

generateUserQrCodes();
