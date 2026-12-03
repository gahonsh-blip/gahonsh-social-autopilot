/**
 * ONE-TIME LinkedIn setup for the GAHONSH autopilot.
 * Paste this at the END of the Apps Script file, press Save, choose the
 * function setupLinkedIn_ now from the Run dropdown, run it once and allow.
 * It writes LINKEDIN_AUTHOR_URN into Script Properties. Nothing else changes.
 */
function setupLinkedIn_() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('LINKEDIN_ACCESS_TOKEN');
  if (!token) {
    Logger.log('NO TOKEN: add LINKEDIN_ACCESS_TOKEN in Project Settings first.');
    return;
  }
  var res = UrlFetchApp.fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  Logger.log('userinfo status: ' + code);
  if (code !== 200) {
    Logger.log('TOKEN REJECTED. Generate a new token at developers.linkedin.com -> your app -> Auth -> OAuth 2.0 tools, scopes openid profile w_member_social, then save it as LINKEDIN_ACCESS_TOKEN and run this again.');
    return;
  }
  var data = JSON.parse(res.getContentText());
  if (!data.sub) {
    Logger.log('No member id in the response: ' + res.getContentText().slice(0, 200));
    return;
  }
  var urn = 'urn:li:person:' + data.sub;
  props.setProperty('LINKEDIN_AUTHOR_URN', urn);
  Logger.log('SAVED LINKEDIN_AUTHOR_URN = ' + urn + ' (name: ' + (data.name || '') + ')');
  Logger.log('LinkedIn is now enabled. The next runDailyPost will include LinkedIn.');
}
