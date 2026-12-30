const { withAndroidManifest, withDangerousMod } = require("@expo/config-plugins");
const fs = require("node:fs");
const path = require("node:path");

const WIDGET_LAYOUT = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:padding="14dp"
    android:background="#30251F">

    <TextView
        android:id="@+id/widget_title"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="flexicredit · Synthetic Overview"
        android:textColor="#D5B79E"
        android:textSize="11sp"
        android:textStyle="bold" />

    <TextView
        android:id="@+id/widget_balance"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="4dp"
        android:text="Balance Hidden (Tap Profile to Show)"
        android:textColor="#FFFCF8"
        android:textSize="15sp"
        android:textStyle="bold" />

    <TextView
        android:id="@+id/widget_quick_add"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="8dp"
        android:text="+ Quick Add Transaction →"
        android:textColor="#D5B79E"
        android:textSize="11sp" />
</LinearLayout>
`;

const WIDGET_INFO = `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="180dp"
    android:minHeight="100dp"
    android:targetCellWidth="3"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/flexicredit_widget"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen" />
`;

const WIDGET_KOTLIN = `package com.flexicredit.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class FlexiCreditWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        val prefs = context.getSharedPreferences("flexicredit_widget_prefs", Context.MODE_PRIVATE)
        val showBalances = prefs.getBoolean("show_balances", false)
        val cachedSummary = prefs.getString("balance_summary", "₹15,200 (Synthetic)") ?: "Synthetic"

        for (appWidgetId in appWidgetIds) {
            val views = RemoteViews(context.packageName, R.layout.flexicredit_widget)
            views.setTextViewText(
                R.id.widget_balance,
                if (showBalances) cachedSummary else "Balance Hidden · Privacy Active"
            )

            val quickIntent = Intent(Intent.ACTION_VIEW, Uri.parse("flexicredit://(tabs)/activity"))
            val pending = PendingIntent.getActivity(
                context,
                appWidgetId,
                quickIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pending)
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
`;

module.exports = function withFlexiAndroidWidget(config) {
  config = withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const resDir = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/res");
      const layoutDir = path.join(resDir, "layout");
      const xmlDir = path.join(resDir, "xml");
      const javaDir = path.join(modConfig.modRequest.platformProjectRoot, "app/src/main/java/com/flexicredit/app");

      fs.mkdirSync(layoutDir, { recursive: true });
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.mkdirSync(javaDir, { recursive: true });

      fs.writeFileSync(path.join(layoutDir, "flexicredit_widget.xml"), WIDGET_LAYOUT);
      fs.writeFileSync(path.join(xmlDir, "flexicredit_widget_info.xml"), WIDGET_INFO);
      fs.writeFileSync(path.join(javaDir, "FlexiCreditWidgetProvider.kt"), WIDGET_KOTLIN);
      return modConfig;
    },
  ]);

  return withAndroidManifest(config, (manifestConfig) => {
    const app = manifestConfig.modResults.manifest.application?.[0];
    if (!app) return manifestConfig;
    app.receiver = app.receiver || [];
    const exists = app.receiver.some((r) => r.$?.["android:name"] === ".FlexiCreditWidgetProvider");
    if (!exists) {
      app.receiver.push({
        $: {
          "android:name": ".FlexiCreditWidgetProvider",
          "android:exported": "false",
          "android:label": "FlexiCredit Financial Summary",
        },
        "intent-filter": [
          {
            action: [{ $: { "android:name": "android.appwidget.action.APPWIDGET_UPDATE" } }],
          },
        ],
        "meta-data": [
          {
            $: {
              "android:name": "android.appwidget.provider",
              "android:resource": "@xml/flexicredit_widget_info",
            },
          },
        ],
      });
    }
    return manifestConfig;
  });
};
