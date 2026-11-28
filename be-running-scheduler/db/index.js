import mongoose from "mongoose";

try {
  console.log(process.env.MONGO_URI)
  const client = await mongoose.connect(process.env.MONGO_URI, {dbName: 'runningApp'});
  // console.log(`Connected to MongoDB @ ${client.connection.host}`);
} catch (error) {
  console.error("Failed to connect to MongoDB:", error);
  process.exit(1);
}
