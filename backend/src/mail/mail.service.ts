import { Injectable,InternalServerErrorException} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'node:crypto';
import { Msg91EmailService } from './msg91-email.service';

@Injectable()
export class MailService {
  constructor(
    private readonly configService: ConfigService,
    private readonly msg91EmailService: Msg91EmailService,
  ) {}

  async sendTempPassword(
    email: string,
    tempPassword: string,
    applicationUrl: string,
  ): Promise<void> {
    const templateId = this.configService.getOrThrow<string>(
      'MSG91_CREDENTIALS_TEMPLATE_ID',
    );

    await this.msg91EmailService.sendEmail(email, email, templateId, {
      company_name: 'KTS',
      employee_email: email,
      temp_password: tempPassword,
      application_url: applicationUrl,
    });
  }

  async sendOtp(email: string, otp: string): Promise<void> {
    const templateId = this.configService.getOrThrow<string>(
      'MSG91_OTP_TEMPLATE_ID',
    );

    await this.msg91EmailService.sendEmail(email, email, templateId, {
      company_name: 'KTS',
      otp,
    });
  }

  async sendCelebrationWish(
    email: string,
    employeeName: string,
    eventType: string,
    message: string,
    senderName: string,
    senderEmail: string,
    variables: Record<string, string>,
    templateId: string,
  ): Promise<void> {
    if (!templateId) {
      throw new InternalServerErrorException(
        'MSG91 celebration template ID is missing',
      );
    }
 
    const normalizedEventType = eventType.trim().toUpperCase();
 
    const fallbackMessage =
      normalizedEventType === 'BIRTHDAY'
        ? 'Wishing you a very happy birthday!'
        : 'Wishing you a happy work anniversary!';
 
    const templateVariables: Record<string, string> = {
      employee_name: variables.employee_name || employeeName || 'Employee',
      companycode: variables.companycode || '',
      companyname: variables.companyname || '',
      birthdaydate: variables.birthdaydate || '',
      joiningdate: variables.joiningdate || '',
      department: variables.department || '',
      employeename: variables.employeename || employeeName || 'Employee',
      sendername: variables.sendername || senderName || 'HRMS Team',
      senderinitials: variables.senderinitials || '',
      senderdesignation: variables.senderdesignation || '',
      custommessage: variables.custommessage || message || fallbackMessage,
 
      // Work Anniversary variable
      years: variables.years || '',
    };
 
    console.log('MSG91 EVENT TYPE:', normalizedEventType);
    console.log('MSG91 TEMPLATE ID:', templateId);
    console.log('MSG91 TEMPLATE VARIABLES:', templateVariables);
 
    await this.msg91EmailService.sendEmail(
      email,
      employeeName || 'Employee',
      templateId,
      templateVariables,
    );
  }

  async sendOtpEmail(
    email: string,
    employeeName: string,
  ): Promise<{
    success: boolean;
    message: string;
    otp: string;
    result: any;
  }> {
    const otp = randomInt(100000, 1000000).toString();

    const templateId = this.configService.getOrThrow<string>(
      'MSG91_OTP_TEMPLATE_ID',
    );

    const result = await this.msg91EmailService.sendEmail(
      email,
      employeeName,
      templateId,
      {
        company_name: 'KTS',
        otp,
      },
    );

    return {
      success: true,
      message: 'MSG91 OTP email request submitted successfully',
      otp,
      result,
    };
  }

  async sendForgotPasswordOtp(
    email: string,
    employeeName: string,
    otp: string,
    mins: string,
  ): Promise<void> {
    const templateId = this.configService.getOrThrow<string>(
      'MSG91_FORGOT_PASSWORD_TEMPLATE_ID',
    );

    await this.msg91EmailService.sendEmail(
      email,
      employeeName || 'Employee',
      templateId,
      {
        username: employeeName || 'Employee',
        otp,
        mins,
        year: new Date().getFullYear().toString(),
        appn: 'HRMS',
      },
    );
  }

  async sendEmployeeWelcomeEmail(
    response: any,
    temporaryPassword: string,
  ): Promise<void> {
    const templateId = this.configService.getOrThrow<string>(
      'MSG91_EMPLOYEE_WELCOME_TEMPLATE_ID',
    );

    const email = response.toemail;
    const employeeName =
      response.employeename || response.FullName || 'Employee';

    if (!email) {
      throw new Error('Employee email not returned from database.');
    }

    await this.msg91EmailService.sendEmail(email, employeeName, templateId, {
      AppName: response.AppName,
      appname: response.appname,
      companyname: response.companyname,
      employeename: employeeName,
      loginemail: response.loginemail,
      temppassword: temporaryPassword,
      expirydatetime: response.expirydatetime,
      LoginUrl: response.LoginUrl,
      loginurl: response.loginurl,
      companyshortname: response.companyshortname,
      SupportEmail: response.SupportEmail,
      supportemail: response.supportemail,
      year: response.year,
    });
  }
  
  async sendLeaveActionEmail(
    email: string,
    employeeName: string,
    actionType: 'APPROVED' | 'REJECTED',
    variables: Record<string, string>,
  ): Promise<any> {
    const templateId = this.configService.getOrThrow<string>(
      actionType === 'APPROVED'
        ? 'MSG91_LEAVE_APPROVAL_TEMPLATE_ID'
        : 'MSG91_LEAVE_REJECTION_TEMPLATE_ID',
    );
 
    const templateVariables: Record<string, string> = {
      companycode: variables.companycode || '',
      companyname: variables.companyname || '',
      recipientname: variables.recipientname || employeeName || '',
      sendername: variables.sendername || '',
      employeename: variables.employeename || employeeName || '',
      leavetype: variables.leavetype || '',
      fromdate: variables.fromdate || '',
      todate: variables.todate || '',
      totaldays: variables.totaldays || '',
      appliedon: variables.appliedon || '',
      comments: variables.comments || '',
      senderdesignation: variables.senderdesignation || '',
    };
 
    const response = await this.msg91EmailService.sendEmail(
      email,
      employeeName || 'Employee',
      templateId,
      templateVariables,
    );
 
    return response;
  }
  
}
