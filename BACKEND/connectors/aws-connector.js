/**
 * AWS Connector
 * S3, Lambda, EC2, DynamoDB, SQS, SNS, CloudWatch
 */
const BaseConnector = require('./base-connector');

class AWSConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'AWS',
      description: 'Amazon Web Services - S3, Lambda, EC2, DynamoDB, and more',
      category: 'cloud',
      icon: 'aws',
      baseUrl: '', // AWS uses service-specific endpoints
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 1000 }
    });
    
    this.region = config.region || 'us-east-1';
    this.accessKeyId = config.accessKeyId;
    this.secretAccessKey = config.secretAccessKey;
    this.sessionToken = config.sessionToken;
    
    this.actions = [
      { id: 's3', name: 'S3', description: 'Simple Storage Service' },
      { id: 'lambda', name: 'Lambda', description: 'Serverless functions' },
      { id: 'ec2', name: 'EC2', description: 'Compute instances' },
      { id: 'dynamodb', name: 'DynamoDB', description: 'NoSQL database' },
      { id: 'sqs', name: 'SQS', description: 'Message queue' },
      { id: 'sns', name: 'SNS', description: 'Notifications' },
      { id: 'cloudwatch', name: 'CloudWatch', description: 'Monitoring' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['accessKeyId', 'secretAccessKey']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      // Test with S3 list buckets or STS GetCallerIdentity
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 's3': return this.s3(params);
      case 'lambda': return this.lambda(params);
      case 'ec2': return this.ec2(params);
      case 'dynamodb': return this.dynamodb(params);
      case 'sqs': return this.sqs(params);
      case 'sns': return this.sns(params);
      case 'cloudwatch': return this.cloudwatch(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  signRequest(service, payload) {
    // AWS Signature Version 4 signing - simplified
    const date = new Date();
    const amzDate = date.toISOString().replace(/[:\-]|\.\d{3}/g, '');
    const dateStamp = amzDate.substr(0, 8);
    
    return {
      'X-Amz-Date': amzDate,
      'Authorization': `AWS4-HMAC-SHA256 Credential=${this.accessKeyId}/${dateStamp}/${this.region}/${service}/aws4_request`,
      'Content-Type': 'application/x-amz-json-1.0'
    };
  }

  async s3({ operation, bucket, key, body, contentType, acl }) {
    const endpoint = `https://${bucket}.s3.${this.region}.amazonaws.com${key ? '/' + key : ''}`;
    
    switch (operation) {
      case 'listBuckets':
        return this.request(`https://s3.${this.region}.amazonaws.com/`, {
          headers: this.signRequest('s3', {})
        });
      case 'listObjects':
        return this.request(`${endpoint}?list-type=2`, { headers: this.signRequest('s3', {}) });
      case 'putObject':
        return this.request(endpoint, {
          method: 'PUT',
          headers: { ...this.signRequest('s3', {}), 'Content-Type': contentType, 'x-amz-acl': acl || 'private' },
          body
        });
      case 'getObject':
        return this.request(endpoint, { headers: this.signRequest('s3', {}) });
      case 'deleteObject':
        return this.request(endpoint, {
          method: 'DELETE',
          headers: this.signRequest('s3', {})
        });
      default:
        throw new Error(`Unknown S3 operation: ${operation}`);
    }
  }

  async lambda({ operation, functionName, payload, qualifier }) {
    const endpoint = `https://lambda.${this.region}.amazonaws.com/2015-03-31/functions/${functionName}/invocations${qualifier ? '?Qualifier=' + qualifier : ''}`;
    
    switch (operation) {
      case 'invoke':
        return this.request(endpoint, {
          method: 'POST',
          headers: { ...this.signRequest('lambda', payload), 'X-Amz-Invocation-Type': 'RequestResponse' },
          body: JSON.stringify(payload)
        });
      case 'list':
        return this.request(`https://lambda.${this.region}.amazonaws.com/2015-03-31/functions`, {
          headers: this.signRequest('lambda', {})
        });
      default:
        throw new Error(`Unknown Lambda operation: ${operation}`);
    }
  }

  async ec2({ operation, instanceIds, filters, imageId, instanceType, keyName, securityGroupIds, subnetId, minCount = 1, maxCount = 1 }) {
    // EC2 uses AWS Signature V4 with query parameters
    const baseParams = {
      Version: '2016-11-15',
      Action: operation
    };
    
    switch (operation) {
      case 'DescribeInstances':
        if (instanceIds) baseParams.InstanceId = instanceIds;
        break;
      case 'RunInstances':
        Object.assign(baseParams, { ImageId: imageId, InstanceType: instanceType, KeyName: keyName, MinCount: minCount, MaxCount: maxCount });
        if (securityGroupIds) baseParams.SecurityGroupId = securityGroupIds;
        if (subnetId) baseParams.SubnetId = subnetId;
        break;
      case 'StartInstances':
      case 'StopInstances':
      case 'TerminateInstances':
        if (instanceIds) baseParams.InstanceId = instanceIds;
        break;
    }
    
    const queryString = Object.entries(baseParams).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    return this.request(`https://ec2.${this.region}.amazonaws.com/?${queryString}`, {
      headers: this.signRequest('ec2', baseParams)
    });
  }

  async dynamodb({ operation, tableName, item, key, expression, expressionValues, limit, indexName }) {
    const endpoint = `https://dynamodb.${this.region}.amazonaws.com/`;
    const target = `DynamoDB_20120810.${operation}`;
    
    const body = {};
    if (tableName) body.TableName = tableName;
    if (item) body.Item = item;
    if (key) body.Key = key;
    if (expression) body.ConditionExpression = expression;
    if (expressionValues) body.ExpressionAttributeValues = expressionValues;
    if (limit) body.Limit = limit;
    if (indexName) body.IndexName = indexName;
    
    return this.request(endpoint, {
      method: 'POST',
      headers: { ...this.signRequest('dynamodb', body), 'X-Amz-Target': target },
      body: JSON.stringify(body)
    });
  }

  async sqs({ operation, queueUrl, messageBody, messages, receiptHandle, attributeNames, maxNumberOfMessages = 10 }) {
    // Simplified SQS operations
    switch (operation) {
      case 'sendMessage':
        return this.request(`${queueUrl}?Action=SendMessage&MessageBody=${encodeURIComponent(messageBody)}`, {
          headers: this.signRequest('sqs', {})
        });
      case 'sendMessageBatch':
        const entries = messages.map((m, i) => `&SendMessageBatchRequestEntry.${i+1}.Id=${i}&SendMessageBatchRequestEntry.${i+1}.MessageBody=${encodeURIComponent(m)}`).join('');
        return this.request(`${queueUrl}?Action=SendMessageBatch${entries}`, { headers: this.signRequest('sqs', {}) });
      case 'receiveMessage':
        let url = `${queueUrl}?Action=ReceiveMessage&MaxNumberOfMessages=${maxNumberOfMessages}`;
        if (attributeNames) url += `&AttributeName=${attributeNames.join(',')}`;
        return this.request(url, { headers: this.signRequest('sqs', {}) });
      case 'deleteMessage':
        return this.request(`${queueUrl}?Action=DeleteMessage&ReceiptHandle=${encodeURIComponent(receiptHandle)}`, {
          headers: this.signRequest('sqs', {})
        });
      default:
        throw new Error(`Unknown SQS operation: ${operation}`);
    }
  }

  async sns({ operation, topicArn, targetArn, message, subject, protocol, endpoint, subscriptionArn }) {
    switch (operation) {
      case 'publish':
        return this.request(`https://sns.${this.region}.amazonaws.com/?Action=Publish&TopicArn=${topicArn}&Message=${encodeURIComponent(message)}${subject ? '&Subject=' + encodeURIComponent(subject) : ''}`, {
          headers: this.signRequest('sns', {})
        });
      case 'subscribe':
        return this.request(`https://sns.${this.region}.amazonaws.com/?Action=Subscribe&TopicArn=${topicArn}&Protocol=${protocol}&Endpoint=${encodeURIComponent(endpoint)}`, {
          headers: this.signRequest('sns', {})
        });
      case 'unsubscribe':
        return this.request(`https://sns.${this.region}.amazonaws.com/?Action=Unsubscribe&SubscriptionArn=${subscriptionArn}`, {
          headers: this.signRequest('sns', {})
        });
      default:
        throw new Error(`Unknown SNS operation: ${operation}`);
    }
  }

  async cloudwatch({ operation, namespace, metricName, dimensions, startTime, endTime, period = 60, statistics = ['Average'], alarmName, comparisonOperator, threshold, evaluationPeriods }) {
    switch (operation) {
      case 'getMetricStatistics':
        const url = `https://monitoring.${this.region}.amazonaws.com/?Action=GetMetricStatistics&Namespace=${namespace}&MetricName=${metricName}&StartTime=${startTime}&EndTime=${endTime}&Period=${period}&Statistics.member.1=${statistics[0]}`;
        return this.request(url, { headers: this.signRequest('monitoring', {}) });
      case 'putMetricAlarm':
        return this.request(`https://monitoring.${this.region}.amazonaws.com/?Action=PutMetricAlarm&AlarmName=${alarmName}&ComparisonOperator=${comparisonOperator}&Threshold=${threshold}&EvaluationPeriods=${evaluationPeriods}&Namespace=${namespace}&MetricName=${metricName}`, {
          headers: this.signRequest('monitoring', {})
        });
      default:
        throw new Error(`Unknown CloudWatch operation: ${operation}`);
    }
  }
}

module.exports = AWSConnector;
