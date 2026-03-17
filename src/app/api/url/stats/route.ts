import { NextRequest, NextResponse } from 'next/server';
import { getShortenedUrl, getVisitsForUrl, getVisitStats } from '@/lib/firebase-db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shortCode = searchParams.get('shortCode');
    const userId = searchParams.get('userId');

    if (!shortCode || !userId) {
      return NextResponse.json(
        { error: 'shortCode and userId are required' },
        { status: 400 }
      );
    }

    // Get URL from Firebase Realtime Database
    const url = await getShortenedUrl(shortCode);

    if (!url) {
      return NextResponse.json(
        { error: 'URL not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (url.userId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Get detailed visit statistics from Firebase
    const visitStats = await getVisitStats(shortCode);
    const visits = await getVisitsForUrl(shortCode);

    return NextResponse.json({
      success: true,
      stats: {
        totalClicks: url.clicks,
        totalVisits: visitStats.totalVisits,
        uniqueVisitors: visitStats.uniqueVisitors,
        countries: visitStats.countries,
        cities: visitStats.cities,
        devices: visitStats.devices,
        browsers: visitStats.browsers,
        osList: visitStats.osList,
        screenResolutions: visitStats.screenResolutions,
        languages: visitStats.languages,
        isps: visitStats.isps,
      },
      visits: visits.slice(0, 100).map(v => ({
        id: v.id,
        ip: v.ip,
        isp: v.isp,
        org: v.org,
        as: v.as,
        country: v.country,
        countryCode: v.countryCode,
        city: v.city,
        region: v.region,
        regionName: v.regionName,
        timezone: v.timezone,
        latitude: v.latitude,
        longitude: v.longitude,
        device: v.device,
        deviceBrand: v.deviceBrand,
        deviceModel: v.deviceModel,
        browser: v.browser,
        browserVersion: v.browserVersion,
        os: v.os,
        osVersion: v.osVersion,
        screenResolution: v.screenResolution,
        language: v.language,
        referer: v.referer,
        createdAt: v.createdAt,
      })),
    });
  } catch (error) {
    console.error('Get URL stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
