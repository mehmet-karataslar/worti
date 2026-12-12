import { Redirect } from 'expo-router';
import React from 'react';

/** The progress screen now lives in the parents' area as the report tab. */
export default function ProgressRedirect() {
  return <Redirect href={'/settings?tab=report' as never} />;
}
