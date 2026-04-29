const RiskReport = require('../models/RiskReport');

class RiskReportRepository {
  static async findByTypeAndPeriod(reportType, startDate, endDate) {
    return RiskReport.findOne({
      reportType,
      'period.startDate': startDate,
      'period.endDate': endDate
    });
  }

  static async create(reportData) {
    return RiskReport.create(reportData);
  }
}

module.exports = RiskReportRepository;
