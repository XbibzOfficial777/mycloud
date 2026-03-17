import { NextRequest, NextResponse } from 'next/server';
import { getShortenedUrl, incrementUrlClicks, saveVisit } from '@/lib/firebase-db';

// Advanced user agent parsing
function parseUserAgent(userAgent: string): {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  device: string;
  deviceBrand: string;
  deviceModel: string;
} {
  let browser = 'Unknown';
  let browserVersion = '';
  let os = 'Unknown';
  let osVersion = '';
  let device = 'Desktop';
  let deviceBrand = '';
  let deviceModel = '';

  // Detect Browser
  if (userAgent.includes('Edg/')) {
    browser = 'Microsoft Edge';
    const match = userAgent.match(/Edg\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('OPR/') || userAgent.includes('Opera')) {
    browser = 'Opera';
    const match = userAgent.match(/OPR\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('Chrome/') && !userAgent.includes('Edg/')) {
    browser = 'Google Chrome';
    const match = userAgent.match(/Chrome\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('Firefox/')) {
    browser = 'Mozilla Firefox';
    const match = userAgent.match(/Firefox\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('Safari/') && !userAgent.includes('Chrome/')) {
    browser = 'Apple Safari';
    const match = userAgent.match(/Version\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('SamsungBrowser/')) {
    browser = 'Samsung Internet';
    const match = userAgent.match(/SamsungBrowser\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  } else if (userAgent.includes('UCBrowser/')) {
    browser = 'UC Browser';
    const match = userAgent.match(/UCBrowser\/(\d+\.?\d*)/);
    if (match) browserVersion = match[1];
  }

  // Detect OS and Version
  if (userAgent.includes('Windows NT 10.0')) {
    os = 'Windows';
    osVersion = '10/11';
  } else if (userAgent.includes('Windows NT 6.3')) {
    os = 'Windows';
    osVersion = '8.1';
  } else if (userAgent.includes('Windows NT 6.2')) {
    os = 'Windows';
    osVersion = '8';
  } else if (userAgent.includes('Windows NT 6.1')) {
    os = 'Windows';
    osVersion = '7';
  } else if (userAgent.includes('Windows')) {
    os = 'Windows';
  } else if (userAgent.includes('Mac OS X')) {
    os = 'macOS';
    const match = userAgent.match(/Mac OS X (\d+[._]\d+[._]?\d*)/);
    if (match) osVersion = match[1].replace(/_/g, '.');
  } else if (userAgent.includes('Android')) {
    os = 'Android';
    const match = userAgent.match(/Android (\d+(\.\d+)*)/);
    if (match) osVersion = match[1];
    
    // Detect Android device brand/model
    if (userAgent.includes('Samsung')) deviceBrand = 'Samsung';
    else if (userAgent.includes('Xiaomi') || userAgent.includes('Redmi')) deviceBrand = 'Xiaomi';
    else if (userAgent.includes('OPPO')) deviceBrand = 'OPPO';
    else if (userAgent.includes('Vivo')) deviceBrand = 'Vivo';
    else if (userAgent.includes('OnePlus')) deviceBrand = 'OnePlus';
    else if (userAgent.includes('Realme')) deviceBrand = 'Realme';
    else if (userAgent.includes('Huawei')) deviceBrand = 'Huawei';
    else if (userAgent.includes('Pixel')) deviceBrand = 'Google';
    
    // Try to extract model
    const modelMatch = userAgent.match(/\(([^;]+);\s*([^)]+)\)/);
    if (modelMatch) {
      deviceModel = modelMatch[2].trim();
    }
  } else if (userAgent.includes('iPhone')) {
    os = 'iOS';
    device = 'Mobile';
    deviceBrand = 'Apple';
    deviceModel = 'iPhone';
    const match = userAgent.match(/OS (\d+[._]\d+)/);
    if (match) osVersion = match[1].replace('_', '.');
  } else if (userAgent.includes('iPad')) {
    os = 'iOS';
    device = 'Tablet';
    deviceBrand = 'Apple';
    deviceModel = 'iPad';
    const match = userAgent.match(/OS (\d+[._]\d+)/);
    if (match) osVersion = match[1].replace('_', '.');
  } else if (userAgent.includes('Linux')) {
    os = 'Linux';
    if (userAgent.includes('Ubuntu')) os = 'Ubuntu';
    else if (userAgent.includes('Fedora')) os = 'Fedora';
    else if (userAgent.includes('Debian')) os = 'Debian';
  } else if (userAgent.includes('CrOS')) {
    os = 'Chrome OS';
  }

  // Detect Device Type
  if (/Mobile|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|Opera Mobi/i.test(userAgent)) {
    device = 'Mobile';
  } else if (/Tablet|iPad|Kindle|Silk/i.test(userAgent)) {
    device = 'Tablet';
  } else if (/TV|SmartTV|SMART-TV/i.test(userAgent)) {
    device = 'TV';
  } else if (/Bot|Spider|Crawler|Scraper/i.test(userAgent)) {
    device = 'Bot';
  } else if (device === 'Desktop') {
    // Keep Desktop
  }

  return { browser, browserVersion, os, osVersion, device, deviceBrand, deviceModel };
}

// Reverse geocoding using OpenStreetMap Nominatim (FREE, no API key needed)
async function reverseGeocode(lat: number, lon: number): Promise<{
  city: string | null;
  region: string | null;
  regionName: string | null;
  country: string | null;
  countryCode: string | null;
  timezone: string | null;
}> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'WebCloud-URLShortener/1.0',
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);
    
    const data = await response.json();
    console.log('[Reverse Geocode] Nominatim result for', lat, lon, ':', JSON.stringify(data.address, null, 2));
    
    if (data.address) {
      const addr = data.address as Record<string, string | undefined>;
      // Extract region code from ISO3166-2-lvl4 if available (e.g., "ID-JI" -> "JI")
      const isoCode = addr['ISO3166-2-lvl4'] || addr['ISO3166-2-lvl3'];
      const regionCode = isoCode ? isoCode.split('-')[1] : null;
      
      return {
        // City can be in various fields depending on location
        city: addr.city || addr.town || addr.village || addr.municipality || addr.county || null,
        region: addr.state_code || regionCode || addr.state || addr.province || null,
        regionName: addr.state || addr.province || addr.region || addr.county || null,
        country: addr.country || null,
        countryCode: addr.country_code?.toUpperCase() || null,
        timezone: null, // Nominatim doesn't provide timezone
      };
    }
  } catch (error) {
    console.error('[Reverse Geocode] Error:', error);
  }
  
  return {
    city: null,
    region: null,
    regionName: null,
    country: null,
    countryCode: null,
    timezone: null,
  };
}

// Get timezone from coordinates using timezone API
async function getTimezoneFromCoords(lat: number, lon: number): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    // Using timezoneapi.io (free tier)
    const response = await fetch(
      `https://timezoneapi.io/api/ip/?lat=${lat}&lon=${lon}`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    
    const data = await response.json();
    if (data.data?.timezone?.id) {
      return data.data.timezone.id;
    }
  } catch (error) {
    // Fallback: calculate timezone offset
    console.log('[Timezone] Using offset calculation');
  }
  
  // Fallback: try to get from browser's Intl API on client side
  return null;
}

// Get comprehensive geolocation from IP using multiple services for reliability
async function getGeoLocation(ip: string): Promise<{
  country: string | null;
  countryCode: string | null;
  city: string | null;
  region: string | null;
  regionName: string | null;
  timezone: string | null;
  lat: number | null;
  lon: number | null;
  isp: string | null;
  org: string | null;
  as: string | null;
}> {
  const emptyResult = {
    country: null, countryCode: null, city: null, region: null,
    regionName: null, timezone: null, lat: null, lon: null,
    isp: null, org: null, as: null
  };

  // Check for private/local IPs
  const isPrivateIP = !ip || ip === 'Unknown' || ip === '127.0.0.1' || 
      ip.startsWith('192.168.') || ip.startsWith('10.') || 
      ip.startsWith('172.16.') || ip.startsWith('172.17.') ||
      ip.startsWith('172.18.') || ip.startsWith('172.19.') ||
      ip.startsWith('172.20.') || ip.startsWith('172.21.') ||
      ip.startsWith('172.22.') || ip.startsWith('172.23.') ||
      ip.startsWith('172.24.') || ip.startsWith('172.25.') ||
      ip.startsWith('172.26.') || ip.startsWith('172.27.') ||
      ip.startsWith('172.28.') || ip.startsWith('172.29.') ||
      ip.startsWith('172.30.') || ip.startsWith('172.31.') ||
      ip === '::1' || ip.startsWith('::ffff:') ||
      ip.startsWith('fc00:') || ip.startsWith('fd00:') ||
      ip.startsWith('fe80:') || ip.startsWith('169.254.');

  if (isPrivateIP) {
    console.log('[GeoLocation] Private IP detected:', ip, '- Using public IP lookup fallback');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(
        'http://ip-api.com/json/?fields=status,country,countryCode,region,regionName,city,timezone,lat,lon,isp,org,as,query',
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      
      const data = await response.json();
      console.log('[GeoLocation] Public IP lookup result:', JSON.stringify(data, null, 2));
      
      if (data.status === 'success') {
        return {
          country: data.country,
          countryCode: data.countryCode,
          city: data.city,
          region: data.region,
          regionName: data.regionName,
          timezone: data.timezone,
          lat: data.lat,
          lon: data.lon,
          isp: data.isp,
          org: data.org,
          as: data.as,
        };
      }
    } catch (error) {
      console.error('[GeoLocation] Public IP lookup error:', error);
    }
    return emptyResult;
  }

  // Try ip-api.com first (free, comprehensive)
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(
      `http://ip-api.com/json/${ip}?fields=status,country,countryCode,region,regionName,city,timezone,lat,lon,isp,org,as`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    
    const data = await response.json();
    console.log('[GeoLocation] ip-api.com result for', ip, ':', JSON.stringify(data, null, 2));
    
    if (data.status === 'success') {
      return {
        country: data.country,
        countryCode: data.countryCode,
        city: data.city,
        region: data.region,
        regionName: data.regionName,
        timezone: data.timezone,
        lat: data.lat,
        lon: data.lon,
        isp: data.isp,
        org: data.org,
        as: data.as,
      };
    }
  } catch (error) {
    console.error('[GeoLocation] ip-api.com error:', error);
  }

  // Fallback to ipapi.co if ip-api.com fails
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(
      `https://ipapi.co/${ip}/json/`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    
    const data = await response.json();
    console.log('[GeoLocation] ipapi.co result for', ip, ':', JSON.stringify(data, null, 2));
    
    if (!data.error) {
      return {
        country: data.country_name,
        countryCode: data.country_code,
        city: data.city,
        region: data.region_code,
        regionName: data.region,
        timezone: data.timezone,
        lat: data.latitude,
        lon: data.longitude,
        isp: data.org,
        org: data.org,
        as: data.asn,
      };
    }
  } catch (error) {
    console.error('[GeoLocation] ipapi.co error:', error);
  }

  console.log('[GeoLocation] All geolocation services failed for IP:', ip);
  return emptyResult;
}

// Map timezone to country for better location accuracy
function getCountryFromTimezone(timezone: string): { country: string; countryCode: string } | null {
  const tzToCountry: Record<string, { country: string; countryCode: string }> = {
    // Indonesia
    'Asia/Jakarta': { country: 'Indonesia', countryCode: 'ID' },
    'Asia/Pontianak': { country: 'Indonesia', countryCode: 'ID' },
    'Asia/Makassar': { country: 'Indonesia', countryCode: 'ID' },
    'Asia/Bangkok': { country: 'Thailand', countryCode: 'TH' },
    'Asia/Singapore': { country: 'Singapore', countryCode: 'SG' },
    'Asia/Kuala_Lumpur': { country: 'Malaysia', countryCode: 'MY' },
    'Asia/Manila': { country: 'Philippines', countryCode: 'PH' },
    'Asia/Hong_Kong': { country: 'Hong Kong', countryCode: 'HK' },
    'Asia/Tokyo': { country: 'Japan', countryCode: 'JP' },
    'Asia/Seoul': { country: 'South Korea', countryCode: 'KR' },
    'Asia/Shanghai': { country: 'China', countryCode: 'CN' },
    'Asia/Taipei': { country: 'Taiwan', countryCode: 'TW' },
    'America/New_York': { country: 'United States', countryCode: 'US' },
    'America/Los_Angeles': { country: 'United States', countryCode: 'US' },
    'America/Chicago': { country: 'United States', countryCode: 'US' },
    'Europe/London': { country: 'United Kingdom', countryCode: 'GB' },
    'Europe/Paris': { country: 'France', countryCode: 'FR' },
    'Europe/Berlin': { country: 'Germany', countryCode: 'DE' },
    'Australia/Sydney': { country: 'Australia', countryCode: 'AU' },
    'Asia/Dubai': { country: 'United Arab Emirates', countryCode: 'AE' },
    'Asia/Kolkata': { country: 'India', countryCode: 'IN' },
  };
  
  // Check exact match first
  if (tzToCountry[timezone]) {
    return tzToCountry[timezone];
  }
  
  // Check partial match (e.g., Asia/Jakarta -> Asia/)
  const region = timezone.split('/')[0];
  if (region === 'Asia') {
    // Most Asian timezones not listed above
    return { country: 'Asia', countryCode: 'AS' };
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('[Track Visit] Received body:', JSON.stringify(body, null, 2));
    const { shortCode, latitude, longitude, screenWidth, screenHeight, devicePixelRatio, language, languages, timezone: browserTimezone, realPublicIP } = body;
    console.log('[Track Visit] Parsed - shortCode:', shortCode, 'GPS:', latitude, longitude, 'timezone:', browserTimezone, 'realPublicIP:', realPublicIP);

    if (!shortCode) {
      return NextResponse.json(
        { error: 'shortCode is required' },
        { status: 400 }
      );
    }

    // Find URL in Firebase
    const url = await getShortenedUrl(shortCode);

    if (!url) {
      return NextResponse.json(
        { error: 'URL not found' },
        { status: 404 }
      );
    }

    // Get visitor info
    const userAgent = request.headers.get('user-agent') || '';
    
    // Get IP address - prioritize real public IP from browser, then fall back to headers
    const ip = realPublicIP ||
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      request.headers.get('true-client-ip') ||
      request.headers.get('fastly-client-ip') ||
      request.headers.get('x-client-ip') ||
      'Unknown';
    
    console.log('[Track Visit] Using IP for lookup:', ip, realPublicIP ? '(from browser)' : '(from headers)');
    
    const referer = request.headers.get('referer') || null;

    // Parse user agent for detailed device info
    const parsedUA = parseUserAgent(userAgent);

    // Get comprehensive geolocation from IP (this includes ISP info!)
    const geoLocation = await getGeoLocation(ip);

    // Initialize location data with IP-based data
    let finalLocation = {
      country: geoLocation.country,
      countryCode: geoLocation.countryCode,
      city: geoLocation.city,
      region: geoLocation.region,
      regionName: geoLocation.regionName,
      timezone: geoLocation.timezone,
      latitude: latitude || geoLocation.lat,
      longitude: longitude || geoLocation.lon,
    };

    // If GPS coordinates are available, use reverse geocoding for ACCURATE location
    if (latitude && longitude) {
      console.log('[Track Visit] GPS coordinates available:', latitude, longitude, '- Performing reverse geocoding...');
      
      const gpsLocation = await reverseGeocode(latitude, longitude);
      
      // Override IP-based location with GPS-based location (more accurate!)
      if (gpsLocation.city) finalLocation.city = gpsLocation.city;
      if (gpsLocation.region) finalLocation.region = gpsLocation.region;
      if (gpsLocation.regionName) finalLocation.regionName = gpsLocation.regionName;
      if (gpsLocation.country) finalLocation.country = gpsLocation.country;
      if (gpsLocation.countryCode) finalLocation.countryCode = gpsLocation.countryCode;
      
      // Use browser timezone if available (most accurate for user's actual timezone)
      if (browserTimezone) {
        finalLocation.timezone = browserTimezone;
      } else {
        // Try to get timezone from coordinates
        const tz = await getTimezoneFromCoords(latitude, longitude);
        if (tz) finalLocation.timezone = tz;
        else if (geoLocation.timezone) finalLocation.timezone = geoLocation.timezone;
      }
      
      console.log('[Track Visit] GPS-based location:', JSON.stringify({
        city: finalLocation.city,
        region: finalLocation.regionName,
        country: finalLocation.country,
        countryCode: finalLocation.countryCode,
        timezone: finalLocation.timezone,
      }, null, 2));
    } else if (browserTimezone) {
      // Fallback: Use browser timezone to determine country when GPS not available
      console.log('[Track Visit] No GPS, using browser timezone:', browserTimezone);
      const tzCountry = getCountryFromTimezone(browserTimezone);
      if (tzCountry) {
        // Only override if IP location seems wrong (sandbox/proxy detection)
        // If IP shows US but timezone shows Indonesia, use timezone-based country
        if (geoLocation.countryCode !== tzCountry.countryCode) {
          console.log('[Track Visit] Timezone-based country (', tzCountry.country, ') differs from IP (', geoLocation.country, '), using timezone');
          finalLocation.country = tzCountry.country;
          finalLocation.countryCode = tzCountry.countryCode;
          finalLocation.timezone = browserTimezone;
        }
      }
    }

    // Prepare visitor info for logging and response
    const visitorInfo = {
      ip: ip === 'Unknown' ? null : ip,
      country: finalLocation.country,
      countryCode: finalLocation.countryCode,
      city: finalLocation.city,
      region: finalLocation.region,
      regionName: finalLocation.regionName,
      timezone: finalLocation.timezone,
      latitude: finalLocation.latitude,
      longitude: finalLocation.longitude,
      isp: geoLocation.isp,
      browser: parsedUA.browser,
      browserVersion: parsedUA.browserVersion,
      os: parsedUA.os,
      osVersion: parsedUA.osVersion,
      device: parsedUA.device,
      deviceBrand: parsedUA.deviceBrand,
      deviceModel: parsedUA.deviceModel,
    };

    console.log('[Track Visit] Saving FINAL visit data:', JSON.stringify(visitorInfo, null, 2));

    // Save visit record to Firebase with all details
    await saveVisit({
      shortCode,
      // Network
      ip: ip === 'Unknown' ? null : ip,
      isp: geoLocation.isp,
      org: geoLocation.org,
      as: geoLocation.as,
      // Location (GPS-accurate!)
      country: finalLocation.country,
      countryCode: finalLocation.countryCode,
      city: finalLocation.city,
      region: finalLocation.region,
      regionName: finalLocation.regionName,
      timezone: finalLocation.timezone,
      latitude: finalLocation.latitude,
      longitude: finalLocation.longitude,
      // Device
      userAgent,
      device: parsedUA.device,
      deviceBrand: parsedUA.deviceBrand,
      deviceModel: parsedUA.deviceModel,
      browser: parsedUA.browser,
      browserVersion: parsedUA.browserVersion,
      os: parsedUA.os,
      osVersion: parsedUA.osVersion,
      // Screen
      screenWidth: screenWidth || null,
      screenHeight: screenHeight || null,
      screenResolution: screenWidth && screenHeight ? `${screenWidth}x${screenHeight}` : null,
      devicePixelRatio: devicePixelRatio || null,
      // Browser
      language: language || null,
      languages: languages || null,
      platform: parsedUA.os,
      cookiesEnabled: null,
      doNotTrack: request.headers.get('dnt') || null,
      // Referrer
      referer,
    });

    // Increment click count in Firebase
    await incrementUrlClicks(shortCode);

    console.log('[Track Visit] Visit saved successfully for shortCode:', shortCode);

    return NextResponse.json({
      success: true,
      originalUrl: url.originalUrl,
      visitorInfo: {
        city: visitorInfo.city,
        country: visitorInfo.country,
        ip: visitorInfo.ip,
      },
    });
  } catch (error) {
    console.error('Track visit error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
