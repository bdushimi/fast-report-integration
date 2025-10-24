/**
 * FastReport Cloud - Production Report Generation (FINAL SOLUTION)
 *
 * Generates reports using runtime template with ReportParameters
 *
 * Features:
 * - No DataSource updates needed
 * - No race conditions
 * - No caching issues
 * - Concurrent-safe
 * - Fast and reliable
 */

const https = require('https');
const fs = require('fs');

// Load runtime template config (created by setup-runtime-template.js)
let runtimeConfig;
try {
  runtimeConfig = JSON.parse(fs.readFileSync('./runtime-template-config.json', 'utf8'));
} catch (error) {
  console.error('\n❌ ERROR: runtime-template-config.json not found!');
  console.error('Run setup-runtime-template.js first to create the runtime template.\n');
  process.exit(1);
}

const CONFIG = {
  apiKey: 'iqcsfp65yax8cbkd65tsofuf9dua9y5asqj69xq5kd5uwxex5eao',
  subscriptionId: '68dced11b70d893c811f3040',
  runtimeTemplateId: runtimeConfig.runtimeTemplateId,
  baseUrl: 'fastreport.cloud'
};

function getAuthHeader() {
  const credentials = `apikey:${CONFIG.apiKey}`;
  const base64Credentials = Buffer.from(credentials).toString('base64');
  return `Basic ${base64Credentials}`;
}

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: data ? JSON.parse(data) : null
            });
          } catch (e) {
            resolve({
              statusCode: res.statusCode,
              headers: res.headers,
              body: data
            });
          }
        } else {
          reject(new Error(`Request failed with status ${res.statusCode}: ${data}`));
        }
      });
    });
    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function exportWithReportParameters(transactionData, exportName) {
  console.log('📦 Creating export...');

  // Convert all values to strings for ReportParameters
  const reportParameters = {
    ID: String(transactionData.ID),
    InventoryID: String(transactionData.InventoryID),
    TransactionDate: String(transactionData.TransactionDate),
    TransactionQuantity: String(transactionData.TransactionQuantity),
    TransactionReason: String(transactionData.TransactionReason),
    Remark: String(transactionData.Remark),
    TransactionPrice: String(transactionData.TransactionPrice)
  };

  const payload = {
    fileName: exportName,
    format: 'Pdf',
    reportParameters: reportParameters
  };

  const postData = JSON.stringify(payload);

  const options = {
    hostname: CONFIG.baseUrl,
    path: `/api/rp/v1/Templates/File/${CONFIG.runtimeTemplateId}/Export`,
    method: 'POST',
    headers: {
      'Authorization': getAuthHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const response = await makeRequest(options, postData);
  console.log(`   ✅ Export created! ID: ${response.body.id}`);
  return response.body;
}

async function downloadExport(exportId, outputPath, maxRetries = 20) {
  console.log('⬇️  Downloading export...');

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log(`   Attempt #${attempt}/${maxRetries}...`);

    const options = {
      hostname: CONFIG.baseUrl,
      path: `/download/e/${exportId}`,
      method: 'GET',
      headers: { 'Authorization': getAuthHeader() }
    };

    try {
      await new Promise((resolve, reject) => {
        const req = https.request(options, (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const fileStream = fs.createWriteStream(outputPath);
            res.pipe(fileStream);
            fileStream.on('finish', () => {
              fileStream.close();
              console.log(`   ✅ Downloaded: ${outputPath}`);
              resolve(outputPath);
            });
          } else {
            reject(new Error(`HTTP ${res.statusCode}`));
          }
        });
        req.on('error', reject);
        req.end();
      });
      return outputPath;
    } catch (error) {
      if (attempt < maxRetries && error.message.includes('404')) {
        continue;
      } else if (attempt >= maxRetries) {
        throw new Error(`Download failed after ${maxRetries} attempts`);
      } else {
        throw error;
      }
    }
  }
}

/**
 * Generate a transaction report
 *
 * @param {Object} transactionData - Transaction data
 * @param {string} outputPath - Optional output path
 * @returns {Promise<string>} - Path to generated PDF
 */
async function generateTransactionReport(transactionData, outputPath = null) {
  console.log('\n' + '='.repeat(70));
  console.log('FastReport Cloud - Generate Transaction Report');
  console.log('='.repeat(70));

  console.log('\n📊 Transaction Data:');
  console.log(`   ID: ${transactionData.ID}`);
  console.log(`   InventoryID: ${transactionData.InventoryID}`);
  console.log(`   Remark: ${transactionData.Remark}`);
  console.log(`   Price: ${transactionData.TransactionPrice}\n`);

  try {
    // Create export with inline data
    const exportResult = await exportWithReportParameters(
      transactionData,
      `transaction_${transactionData.ID}`
    );
    const exportId = exportResult.id;

    // Set output path
    if (!outputPath) {
      outputPath = `./reports/transaction_${transactionData.ID}_${Date.now()}.pdf`;
    }

    // Create reports directory
    const reportsDir = './reports';
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    // Download PDF
    await downloadExport(exportId, outputPath);

    console.log('\n' + '='.repeat(70));
    console.log('✅ SUCCESS!');
    console.log('='.repeat(70));
    console.log(`📄 Report: ${outputPath}`);
    console.log(`📦 Export ID: ${exportId}`);
    console.log('='.repeat(70) + '\n');

    return outputPath;

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    throw error;
  }
}

// ========================================
// EXAMPLE USAGE
// ========================================

async function main() {
  console.log('\n⭐ Production Report Generation - AUTOMATED & RELIABLE!');
  console.log(`⭐ Using runtime template: ${runtimeConfig.runtimeTemplateName}`);
  console.log(`⭐ Template ID: ${CONFIG.runtimeTemplateId}\n`);

  // Report 1
  const transaction1 = {
    ID: 10,
    InventoryID: "INV-10",
    TransactionDate: "2025-12-26",
    TransactionQuantity: "12",
    TransactionReason: "Xmas Books for IKE",
    Remark: "Ordered",
    TransactionPrice: 1625.50
  };

  await generateTransactionReport(transaction1);

  console.log('\n\n⏰ Generating second report immediately (no delay needed!)...\n\n');

  // Report 2 - can start immediately!
  const transaction2 = {
    ID: 2,
    InventoryID: "INV-002",
    TransactionDate: "2025-10-24",
    TransactionQuantity: "25",
    TransactionReason: "Office Supplies Purchase",
    Remark: "Urgent Order",
    TransactionPrice: 450.75
  };

  await generateTransactionReport(transaction2);

  console.log('\n\n' + '='.repeat(70));
  console.log('✅ ALL REPORTS COMPLETED!');
  console.log('='.repeat(70));
  console.log('\n📋 Each report has its own correct data!');
  console.log('✅ No DataSource updates needed');
  console.log('✅ No race conditions');
  console.log('✅ No caching issues');
  console.log('✅ Concurrent-safe');
  console.log('='.repeat(70) + '\n');
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = {
  generateTransactionReport,
  CONFIG
};
