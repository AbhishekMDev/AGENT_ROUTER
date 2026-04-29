class ApiResponse {
  static success(res, data = {}, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      ...data
    });
  }

  static created(res, data = {}, message = 'Created successfully') {
    return ApiResponse.success(res, data, message, 201);
  }

  static error(res, message = 'Error', statusCode = 400, code = 'ERROR') {
    return res.status(statusCode).json({
      success: false,
      code,
      message
    });
  }

  static paginated(res, items, total, limit, skip, message = 'Success') {
    return res.status(200).json({
      success: true,
      message,
      items,
      total,
      limit,
      skip,
      hasMore: skip + items.length < total
    });
  }
}

module.exports = ApiResponse;
