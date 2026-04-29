// Script to download human images from placeholder service
const fs = require('fs');
const path = require('path');
const https = require('https');

// Role data with all Indian names from roles.json
const people = [
  // Executive (A-001 to A-010)
  "Arjun Mehta", "Kavya Rao", "Rohan Shah", "Neha Iyer", "Vikram Sethi",
  "Priya Nair", "Aditya Verma", "Sanya Kapoor", "Rahul Khanna", "Meera Joshi",
  // Business & Strategy (A-011 to A-020)
  "Aman Gupta", "Sneha Kulkarni", "Kunal Jain", "Riya Malhotra", "Dev Arora",
  "Ankit Tiwari", "Pooja Singh", "Nitin Bansal", "Harsh Vardhan", "Isha Sharma",
  // Product & Project (A-021 to A-030)
  "Tanvi Desai", "Rohit Patil", "Ajay Menon", "Simran Kaur", "Deepak Yadav",
  "Nisha Reddy", "Arvind Pillai", "Kriti Sinha", "Gaurav Mishra", "Varun Kapoor",
  // Architecture (A-031 to A-040)
  "Suresh Iyer", "Manish Gupta", "Alok Verma", "Rakesh Das", "Vivek Nair",
  "Karan Malhotra", "Pankaj Singh", "Shweta Jain", "Tarun Mehta", "Divya Shah",
  // Engineering (A-041 to A-055)
  "Rahul Dev", "Mohit Sharma", "Keshav Gupta", "Anjali Verma", "Ravi Patel",
  "Sandeep Yadav", "Nikhil Jain", "Abhishek Roy", "Arjun Singh", "Ritu Saxena",
  "Devansh Khurana", "Sameer Khan", "Kunal Arora", "Rajat Malhotra", "Priyanka Das",
  // Data & AI (A-056 to A-065)
  "Shubham Gupta", "Neeraj Kumar", "Aditi Sharma", "Piyush Jain", "Rachit Verma",
  "Yogesh Patel", "Mehul Shah", "Kritika Singh", "Sahil Arora", "Komal Mehta",
  // Quality & Security (A-066 to A-075)
  "Pankaj Verma", "Rohini Iyer", "Amit Das", "Neha Gupta", "Arvind Singh",
  "Zoya Khan", "Kavita Sharma", "Deepesh Jain", "Saurabh Yadav", "Meena Nair",
  // Design (A-076 to A-080)
  "Riya Kapoor", "Aakash Mehta", "Tanmay Shah", "Sneha Das", "Varsha Jain",
  // Marketing (A-081 to A-090)
  "Arpit Verma", "Nidhi Gupta", "Karan Shah", "Mohini Das", "Rahul Jain",
  "Pooja Mehta", "Ankit Arora", "Rohan Singh", "Isha Jain", "Dev Malhotra",
  // Sales & Finance (A-091 to A-095)
  "Sandeep Gupta", "Vivek Sharma", "Kunal Mehta", "Ritu Jain", "Aman Verma",
  // HR & Operations (A-096 to A-100)
  "Neha Singh", "Rohit Yadav", "Ajay Sharma", "Priya Verma", "Rahul Das",
  // Junior Roles (A-101 to A-103)
  "Riya Sharma", "Aryan Singh", "Priya Gupta",
  // Business Growth (A-104 to A-108)
  "Vikram Joshi", "Anita Singh", "Rajesh Kumar", "Sunita Reddy", "Deepak Nair",
  // Support & Operations (A-109 to A-113)
  "Sanjay Verma", "Priya Malhotra", "Anil Sharma", "Rakesh Yadav", "Suman Das"
];

// Download image from URL
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        res.pipe(fs.createWriteStream(filepath))
          .on('error', reject)
          .once('close', () => resolve(filepath));
      } else {
        res.resume();
        reject(new Error(`Request Failed With a Status Code: ${res.statusCode}`));
      }
    }).on('error', reject);
  });
}

// Generate human images using UI Faces API
async function generateHumanImages() {
  const outputDir = __dirname;
  
  for (const name of people) {
    const filename = name.toLowerCase().replace(' ', '-') + '.jpg';
    const filepath = path.join(outputDir, filename);
    
    try {
      // Using UI Faces API for random human images
      const url = `https://i.pravatar.cc/300?img=${Math.floor(Math.random() * 70)}`;
      await downloadImage(url, filepath);
      console.log(`Downloaded: ${filename}`);
    } catch (error) {
      console.error(`Failed to download ${filename}:`, error.message);
    }
    
    // Add small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('All human images downloaded successfully!');
}

generateHumanImages().catch(console.error);
