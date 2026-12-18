require("dotenv").config({ override: true });
const app = require("./app");
const { connectDB } = require("./config/db");

const PORT = process.env.PORT || 5000;

connectDB().catch((err) => {
  console.error("Could not connect to MongoDB:", err);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
