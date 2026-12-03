/**
 * LinkedIn fix for the live Apps Script project "gahonsh sosolmidiya atomitan"
 * (script id 15xZnmrEiKgX9cDhCCYilJ2IZUnjtH27Oi_L8jp7ZgWrEq4vtPKvgJQZw)
 *
 * WHY LINKEDIN NEVER POSTED
 * ------------------------
 * The live code disables the channel like this:
 *
 *     function hasLinkedIn_() {
 *       return !!(prop_('LINKEDIN_ACCESS_TOKEN') && prop_('LINKEDIN_AUTHOR_URN'));
 *     }
 *
 * Script Properties contain LINKEDIN_ACCESS_TOKEN but no LINKEDIN_AUTHOR_URN,
 * so hasLinkedIn_() returned false and LinkedIn was skipped on every run
 * ("missing linkedin token or author urn") before it ever called the API.
 *
 * The author URN does not need to be typed by hand: LinkedIn's /v2/userinfo
 * returns the member id (`sub`) for any valid token, and urn:li:person:<sub>
 * is the author. This patch derives it once and caches it in Script
 * Properties, so only the token has to be present.
 *
 * SECURITY NOTE: the token currently in Script Properties was tested against
 * api.linkedin.com/v2/userinfo and answered 401 INVALID_ACCESS_TOKEN, so it
 * is expired or was copied incompletely. A new token is still required; this
 * patch only removes the second blocker.
 *
 * HOW TO APPLY (one paste)
 * 1. Open the project, replace the existing hasLinkedIn_() line with the two
 *    functions below.
 * 2. In publishLinkedIn_(), replace the first three lines:
 *
 *       var token = prop_('LINKEDIN_ACCESS_TOKEN');
 *       var author = prop_('LINKEDIN_AUTHOR_URN');
 *       if (!token || !author) return { channel: 'linkedin', ok: false, skipped: true, error: 'missing linkedin token or author urn' };
 *
 *    with:
 *
 *       var token = prop_('LINKEDIN_ACCESS_TOKEN');
 *       if (!token) return { channel: 'linkedin', ok: false, skipped: true, error: 'missing LINKEDIN_ACCESS_TOKEN' };
 *       var author = linkedInAuthorUrn_(token);
 *       if (!author) return { channel: 'linkedin', ok: false, error: 'linkedin_token_rejected: the token cannot read /v2/userinfo, so it is expired or lacks openid+profile+w_member_social' };
 *
 * 3. Save, then run testLinkedInAuthor() once from the editor.
 */

function hasLinkedIn_() {
  return !!prop_('LINKEDIN_ACCESS_TOKEN');
}

/** Derives and caches urn:li:person:<sub> from the token itself. */
function linkedInAuthorUrn_(token) {
  var cached = prop_('LINKEDIN_AUTHOR_URN');
  if (cached) return cached;
  try {
    var r = UrlFetchApp.fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true
    });
    if (r.getResponseCode() === 200) {
      var j = JSON.parse(r.getContentText() || '{}');
      if (j.sub) {
        var urn = 'urn:li:person:' + j.sub;
        PropertiesService.getScriptProperties().setProperty('LINKEDIN_AUTHOR_URN', urn);
        return urn;
      }
    }
  } catch (e) {}
  return '';
}

/** Run once from the editor to see the result in the execution log. */
function testLinkedInAuthor() {
  var token = prop_('LINKEDIN_ACCESS_TOKEN');
  if (!token) { Logger.log('no LINKEDIN_ACCESS_TOKEN in Script Properties'); return; }
  var r = UrlFetchApp.fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true
  });
  Logger.log('status ' + r.getResponseCode() + ' body ' + r.getContentText().slice(0, 200));
  var urn = linkedInAuthorUrn_(token);
  Logger.log(urn ? 'author urn: ' + urn : 'token rejected: generate a new access token');
}
