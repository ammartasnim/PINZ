const dashboardService = require('../services/dashboardService');

const getStats = async (req, res) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    return res.status(200).json({ status: 'success', data: stats });
  } catch (error) {
    console.error('Error in getStats:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = { getStats };
