const PDFDocument = require("pdfkit");
const axios = require("axios");

// --- COLORS ---
const COLORS = {
  primary: "#003865", // Navy
  secondary: "#ECA72C", // Gold
  action: "#ECA72C", // Secondary/Action color
  surfaceLight: "#F3F4F6", // Light Gray
  surfaceDark: "#1F2937", // Dark Gray
  textDark: "#1f2937", // Slate 900
  textLight: "#6b7280", // Slate 500
  white: "#FFFFFF",
  border: "#E5E7EB",
  success: "#16A34A",
  warning: "#EA580C",
  danger: "#DC2626",
  info: "#3B82F6",
  paper: "#FFFFFF",
};

// --- UTILS ---
async function fetchImageBuffer(url) {
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 15000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
      },
    });
    return response.data;
  } catch (e) {
    console.error(`Failed to fetch image: ${url} - ${e.message}`);
    return null;
  }
}

const formatTitle = (str) => {
  if (!str) return "";
  return str
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatZoneTitle = (zoneId) => {
  if (zoneId.includes("-")) {
    return zoneId.split("-").reverse().map(formatTitle).join(" ");
  }
  return formatTitle(zoneId);
};

// --- DRAWING HELPERS ---
const drawHeader = (doc, date, pageType = "standard") => {
  if (pageType === "visual-log") {
    doc.rect(0, 0, 595.28, 80).fill(COLORS.primary);
    doc.rect(0, 80, 595.28, 6).fill(COLORS.secondary);
    doc
      .fillColor(COLORS.white)
      .fontSize(30)
      .font("Helvetica-Bold")
      .text("CLARITY INSPECTIONS", 40, 20, { characterSpacing: 2 });
    doc
      .fontSize(9)
      .font("Helvetica")
      .text("PROFESSIONAL PROPERTY ASSESSMENT PORTFOLIO", 40, 55, {
        characterSpacing: 3,
      });
    doc.fontSize(14).text(date, 500, 30, { align: "right", width: 60 });
  } else {
    doc.rect(0, 0, 595.28, 70).fill(COLORS.primary);
    doc
      .fillColor(COLORS.white)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("CLARITY INSPECTIONS", 40, 20, { characterSpacing: 1 });
    doc
      .fontSize(10)
      .font("Helvetica")
      .text("Professional Property Assessment", 40, 45);
    doc
      .fontSize(10)
      .font("Helvetica-Bold")
      .text(date, 500, 30, { align: "right", width: 55 });
  }
};

const drawFooter = (doc, pageNum, claim = "") => {
  const y = 800;
  doc
    .moveTo(40, y - 10)
    .lineTo(555, y - 10)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();
  if (claim) {
    doc
      .fillColor(COLORS.textLight)
      .fontSize(10)
      .font("Helvetica-Bold")
      .text(`CLAIM: ${claim.toUpperCase()}`, 40, y);
  }
  doc
    .fillColor(COLORS.primary)
    .fontSize(10)
    .font("Helvetica-Bold")
    .text(`PAGE ${String(pageNum).padStart(2, "0")}`, 500, y, {
      align: "right",
      width: 55,
    });
};

const drawInfoBox = (doc, title, data, x, y, width, height) => {
  doc
    .roundedRect(x, y, width, height, 4)
    .strokeColor(COLORS.border)
    .lineWidth(0.5)
    .stroke();

  doc.save();
  // Fill header area
  doc.roundedRect(x + 0.5, y + 0.5, width - 1, 24, 4).fill(COLORS.primary);
  doc.restore();

  doc
    .fillColor(COLORS.white)
    .fontSize(10)
    .font("Helvetica-Bold")
    .text(title.toUpperCase(), x + 12, y + 8);

  let itemY = y + 35;
  data.forEach((item) => {
    doc
      .fillColor(COLORS.textLight)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text(item.label.toUpperCase(), x + 12, itemY);

    doc
      .fillColor(COLORS.textDark)
      .fontSize(9)
      .font("Helvetica")
      .text(String(item.value || "-"), x + 12, itemY, {
        align: "right",
        width: width - 24,
      });

    itemY += 16;
  });
};

// --- CONCURRENT IMAGE FETCHING POOL ---
const pLimit = (limit) => {
  const queue = [];
  let active = 0;

  const next = () => {
    active--;
    if (queue.length > 0) {
      const { fn, resolve, reject } = queue.shift();
      run(fn, resolve, reject);
    }
  };

  const run = async (fn, resolve, reject) => {
    active++;
    try {
      const result = await fn();
      resolve(result);
    } catch (e) {
      reject(e);
    } finally {
      next();
    }
  };

  return (fn) =>
    new Promise((resolve, reject) => {
      if (active < limit) {
        run(fn, resolve, reject);
      } else {
        queue.push({ fn, resolve, reject });
      }
    });
};

// --- MAIN GENERATOR ---
async function generateReport(job, res) {
  // Disable bufferPages for stability
  const doc = new PDFDocument({ margin: 0, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename=Inspection_Report_${job.claimnumber || "Draft"}.pdf`,
  );
  doc.pipe(res);

  let pageNum = 1;

  const reportDate = new Date(
    job.datecreated || Date.now(),
  ).toLocaleDateString();

  // FILTER ITEMS
  const validItems = (job.items || []).filter(
    (i) => i.photos && i.photos.some((p) => p.remoteUrl),
  );
  const coverItems = validItems.filter((i) =>
    ["risk-photo", "address-photo"].includes(i.subZoneId),
  );
  const gridItems = validItems.filter(
    (i) => !["risk-photo", "address-photo"].includes(i.subZoneId),
  );

  // START FETCHING IMAGES (Lazy loading to save memory)
  const totalPhotos = validItems.reduce(
    (acc, i) => acc + i.photos.filter((p) => p.remoteUrl).length,
    0,
  );
  const zoneCount = new Set(validItems.map((i) => i.zoneId)).size;

  console.log(
    `[Report] Preparing report for ${totalPhotos} images (Lazy Loading Mode)...`,
  );
  const imagePromiseMap = {}; // We will fetch these on-the-fly to save RAM

  // DAMAGE LOGIC (STRICT)
  const slopesList = ["Front", "Right", "Rear", "Left"];

  const getDamagedSlopeDirections = () => {
    return slopesList
      .filter((s) => {
        const zoneId = `slope-${s.toLowerCase()}`;
        const items = gridItems.filter(
          (i) => i.zoneId.toLowerCase() === zoneId,
        );
        return items.some((item) =>
          item.photos.some((p) => {
            const attrs = p.tags?.attributes || {};
            const hasHail =
              Number(attrs.hailHits) > 0 ||
              (Array.isArray(attrs.damageTypes) &&
                attrs.damageTypes.includes("hail"));
            const hasWind =
              Number(attrs.windCreases) > 0 ||
              (Array.isArray(attrs.damageTypes) &&
                attrs.damageTypes.includes("wind"));
            return hasHail || hasWind;
          }),
        );
      })
      .join(", ");
  };
  const damagedRoofText = getDamagedSlopeDirections();
  const hasRoofDamage = damagedRoofText.length > 0;

  const getDamagedElevDirections = () => {
    return slopesList
      .filter((s) => {
        const zoneId = `elevation-${s.toLowerCase()}`;
        const items = gridItems.filter(
          (i) => i.zoneId.toLowerCase() === zoneId,
        );
        return items.some((item) =>
          item.photos.some((p) => {
            const attrs = p.tags?.attributes || {};
            return (
              attrs.damaged === "yes" ||
              (Array.isArray(attrs.damageTypes) && attrs.damageTypes.length > 0)
            );
          }),
        );
      })
      .join(", ");
  };
  const damagedElevText = getDamagedElevDirections();
  const hasElevDamage = damagedElevText.length > 0;

  const getDamagedDrainageDirections = () => {
    // Check for damaged gutters/downspouts specifically
    return slopesList
      .filter((s) => {
        const zoneId = `elevation-${s.toLowerCase()}`;
        const items = gridItems.filter(
          (i) =>
            i.zoneId.toLowerCase() === zoneId &&
            (i.subZoneId === "gutters" ||
              i.subZoneId === "downspouts" ||
              i.subZoneId === "downspout"),
        );
        return items.some((item) =>
          item.photos.some((p) => {
            const attrs = p.tags?.attributes || {};
            return (
              attrs.damaged === "yes" ||
              (Array.isArray(attrs.damageTypes) && attrs.damageTypes.length > 0)
            );
          }),
        );
      })
      .join(", ");
  };
  const damagedGutterText = getDamagedDrainageDirections();
  const hasDrainageDamage = damagedGutterText.length > 0;

  // --- PAGE 1: COVER ---
  drawHeader(doc, reportDate, "standard");
  let y = 100;

  doc.roundedRect(40, y, 515, 40, 2).fill(COLORS.surfaceLight);
  doc
    .fillColor(COLORS.primary)
    .fontSize(18)
    .font("Helvetica-Bold")
    .text("PROPERTY INSPECTION REPORT", 40, y + 12, {
      align: "center",
      width: 515,
    });
  y += 60;

  doc
    .roundedRect(40, y, 515, 120, 2)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();
  const drawField = (lbl, val, x, fY) => {
    doc
      .fillColor(COLORS.textLight)
      .fontSize(9)
      .font("Helvetica-Bold")
      .text(lbl, x, fY);
    doc
      .fillColor(COLORS.textDark)
      .fontSize(11)
      .font("Helvetica")
      .text(val, x + 130, fY);
  };
  drawField("CLIENT NAME:", job.clientname || "N/A", 60, y + 20);
  drawField("PROPERTY ADDRESS:", job.address || "N/A", 60, y + 45);
  drawField("CLAIM NUMBER:", job.claimnumber || "N/A", 60, y + 70);
  drawField("INSPECTOR:", job.inspectorname || "N/A", 60, y + 95);
  y += 140;

  if (coverItems.length > 0) {
    const pY = y;
    let pX = 40;
    for (const item of coverItems) {
      const photo = item.photos.find((p) => p.remoteUrl);
      if (photo) {
        doc
          .fillColor(COLORS.primary)
          .fontSize(10)
          .font("Helvetica-Bold")
          .text(item.subZoneId.replace("-", " ").toUpperCase(), pX, pY);
        // Wait for pool promise
        let buff = null;
        if (imagePromiseMap[photo.remoteUrl]) {
          buff = await imagePromiseMap[photo.remoteUrl];
        }
        doc.save();
        doc.roundedRect(pX, pY + 15, 245, 185, 2).clip();
        if (buff)
          doc.image(buff, pX, pY + 15, {
            width: 245,
            height: 185,
            fit: [245, 185],
          });
        else {
          doc.rect(pX, pY + 15, 245, 185).fill(COLORS.surfaceLight);
          doc
            .fillColor(COLORS.textLight)
            .text("IMAGE N/A", pX, pY + 100, { width: 245, align: "center" });
        }
        doc.restore();
        pX += 270;
      }
    }
    y += 220;
  }

  doc.rect(40, y, 515, 40).fill(COLORS.surfaceLight);
  doc.rect(40, y, 4, 40).fill(COLORS.primary);
  doc
    .fillColor(COLORS.textDark)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text("REPORT SUMMARY", 55, y + 10);
  doc.fillColor(COLORS.textLight).font("Helvetica").fontSize(9);
  // Extract orientation from risk photo
  const riskPhoto = gridItems
    .flatMap((i) => i.photos || [])
    .find((p) => p.subZoneId === "risk-photo");
  const orientation = riskPhoto?.tags?.attributes?.orientation;
  const orientStr = orientation
    ? `  |  Facing: ${orientation.toUpperCase()}`
    : "";

  doc
    .fillColor(COLORS.textLight)
    .font("Helvetica")
    .fontSize(9)
    .text(
      `Total Photos: ${totalPhotos}  |  Zones Identified: ${zoneCount}${orientStr}`,
      55,
      y + 24,
    );

  y += 65;

  // Condition Tiles (Redesign)
  doc
    .fontSize(14)
    .fillColor(COLORS.primary)
    .font("Helvetica-Bold")
    .text("SYSTEM CONDITION OVERVIEW", 40, y);
  doc.rect(40, y + 18, 515, 1).fill(COLORS.border);
  y += 35;

  const tileW = 165;
  let tileX = 40;
  const tiles = [
    {
      t: "ROOF SYSTEM",
      s: hasRoofDamage ? "POTENTIAL STORM IMPACT" : "NO DAMAGE OBSERVED",
      c: hasRoofDamage ? COLORS.danger : COLORS.success,
      sub: hasRoofDamage
        ? `Affecting ${damagedRoofText}`
        : "Inspected & Verified",
    },
    {
      t: "EXTERIOR SHELL",
      s: hasElevDamage ? "POTENTIAL STORM IMPACT" : "NO DAMAGE OBSERVED",
      c: hasElevDamage ? COLORS.warning : COLORS.success,
      sub: hasElevDamage
        ? `Affecting ${damagedElevText}`
        : "Inspected & Verified",
    },
    {
      t: "DRAINAGE SYSTEM",
      s: hasDrainageDamage ? "POTENTIAL STORM IMPACT" : "NO DAMAGE OBSERVED",
      c: hasDrainageDamage ? COLORS.warning : COLORS.success,
      sub: hasDrainageDamage
        ? `Affecting ${damagedGutterText}`
        : "Inspected & Verified",
    },
  ];

  tiles.forEach((tile) => {
    // Tile Container
    doc
      .roundedRect(tileX, y, tileW, 90, 4)
      .fill("#FFFFFF")
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();

    // Vertical Status Bar (The "High End" touch)
    doc.roundedRect(tileX, y, 5, 90, 4).fill(tile.c);
    doc.rect(tileX + 3, y, 2, 90).fill(tile.c); // Square off the inner edge

    doc
      .fillColor(COLORS.textLight)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text(tile.t, tileX + 15, y + 15);

    doc
      .fillColor(tile.c)
      .fontSize(10)
      .font("Helvetica-Bold")
      .text(tile.s.toUpperCase(), tileX + 15, y + 32, { width: tileW - 25 });

    doc
      .fillColor(COLORS.textDark)
      .fontSize(8)
      .font("Helvetica")
      .text(tile.sub, tileX + 15, y + 62, {
        width: tileW - 25,
        lineBreak: false,
        ellipsis: true,
      });

    tileX += 175;
  });

  drawFooter(doc, pageNum++, job.claimnumber);

  // --- PAGE 2: ADJUSTER DATA DASHBOARD ---
  doc.addPage();
  drawHeader(doc, reportDate, "standard");
  let currentY = 90;

  // -- DATA EXTRACTION HELPERS --
  const getAttr = (zoneId, subZoneId, attrKeys, fallback = "-") => {
    const keys = Array.isArray(attrKeys) ? attrKeys : [attrKeys];
    const item = gridItems.find(
      (i) => i.zoneId === zoneId && i.subZoneId === subZoneId,
    );
    if (!item) return fallback;
    for (const key of keys) {
      const photo = item.photos?.find(
        (p) => p.tags?.attributes?.[key] !== undefined,
      );
      if (photo) return photo.tags.attributes[key];
    }
    // Fallback to item-level data
    if (item.data?.[attrKeys[0]]) return item.data[attrKeys[0]];
    return fallback;
  };

  const getDamageForDirection = (dir) => {
    const slopeId = `slope-${dir.toLowerCase()}`;
    const elevId = `elevation-${dir.toLowerCase()}`;

    // Hail/Wind from Slope
    const slopeItems = gridItems.filter((i) => i.zoneId === slopeId);
    let hail = 0,
      wind = 0;
    slopeItems.forEach((i) => {
      i.photos.forEach((p) => {
        const a = p.tags?.attributes || {};
        if (Number(a.hailHits) > 0) hail += Number(a.hailHits);
        if (Array.isArray(a.damageTypes) && a.damageTypes.includes("hail"))
          hail += 1;
        if (Number(a.windCreases) > 0) wind += Number(a.windCreases);
        if (Array.isArray(a.damageTypes) && a.damageTypes.includes("wind"))
          wind += 1;
      });
    });

    // Siding/Gutter/Windows from Elevation
    const elevItems = gridItems.filter((i) => i.zoneId === elevId);
    let sidingDmg = "No",
      gutterDmg = "No",
      windowDmg = 0;

    elevItems.forEach((i) => {
      const isSiding = i.subZoneId === "siding";
      const isGutter = i.subZoneId === "gutters";
      const isWindow = i.subZoneId === "windows";

      i.photos.forEach((p) => {
        const a = p.tags?.attributes || {};
        const damaged = a.damaged === "yes";
        if (damaged) {
          if (isSiding) sidingDmg = "Yes";
          if (isGutter) gutterDmg = "Yes";
          if (isWindow) windowDmg += Number(a.damagedCount || a.count || 1);
        }
      });
    });

    return {
      dir,
      hail,
      wind,
      sidingDmg,
      gutterDmg,
      windowDmg: windowDmg > 0 ? windowDmg : "0",
    };
  };

  // 1. SYSTEM SPECS (TOP ROW)
  const boxW = 165;
  const boxH = 130;

  // ROOFING BOX
  drawInfoBox(
    doc,
    "Roofing System",
    [
      {
        label: "Material",
        value: getAttr("ladder-system", "layers", "roofingType"),
      },
      {
        label: "Layers",
        value: getAttr(
          "ladder-system",
          "layers",
          ["layers", "count"],
          "1 Layer",
        ),
      },
      {
        label: "Pitch",
        value:
          getAttr(
            "ladder-system",
            "pitch-gauge",
            "pitch",
            getAttr("ladder-system", "gauge-photo", "pitch", "4"),
          ) + "/12",
      },
      {
        label: "Est. Age",
        value: getAttr("slope-front", "slope-overview", "age", "10-15 Yrs"),
      },
      {
        label: "Underlayment",
        value: getAttr("ladder-system", "layers", "feltType", "Synthetic"),
      },
      {
        label: "IWS Status",
        value: getAttr("ladder-system", "layers", "iwsPresent", "Unknown"),
      },
    ],
    40,
    currentY,
    boxW,
    boxH,
  );

  // EXTERIOR BOX
  drawInfoBox(
    doc,
    "Exterior / Shell",
    [
      {
        label: "Siding Mat.",
        value: getAttr("elevation-front", "siding", "material", "Vinyl"),
      },
      {
        label: "Siding Style",
        value: getAttr("elevation-front", "siding", "style", "Standard Lap"),
      },
      {
        label: "Exposure",
        value: getAttr("elevation-front", "siding", "exposure", "4") + '"',
      },
      {
        label: "Overhang",
        value: getAttr("ladder-system", "eave", "overhang", "12") + '"',
      },
      {
        label: "Soffit Type",
        value: formatTitle(
          getAttr("ladder-system", "eave", "soffit", "Vented"),
        ),
      },
    ],
    40 + boxW + 10,
    currentY,
    boxW,
    boxH,
  );

  // DRAINAGE BOX
  drawInfoBox(
    doc,
    "Drainage System",
    [
      {
        label: "Gutter Mat.",
        value: getAttr("elevation-front", "gutters", "material", "Aluminum"),
      },
      {
        label: "Gutter Size",
        value:
          getAttr("elevation-front", "gutters", ["size", "gutterWidth"], "5") +
          '"',
      },
      {
        label: "Gutter Color",
        value: getAttr("elevation-front", "gutters", "color", "White"),
      },
      {
        label: "D-Spout Size",
        value: getAttr(
          "elevation-front",
          "gutters",
          "downspoutSize",
          "2x3 Standard",
        ),
      },
    ],
    40 + (boxW + 10) * 2,
    currentY,
    boxW,
    boxH,
  );

  currentY += boxH + 30;

  // 2. DAMAGE MATRIX
  doc
    .fillColor(COLORS.primary)
    .fontSize(12)
    .font("Helvetica-Bold")
    .text("DAMAGE MATRIX BY DIRECTION", 40, currentY);
  currentY += 18;

  const matrixHeaders = [
    "Direction",
    "Hail Hits",
    "Wind Creases",
    "Siding Dmg",
    "Gutter Dmg",
    "Window Dmg",
  ];
  const matrixColW = 515 / matrixHeaders.length;

  // Header Row
  doc.roundedRect(40, currentY, 515, 22, 2).fill(COLORS.surfaceLight);
  doc.fillColor(COLORS.primary).fontSize(9).font("Helvetica-Bold");
  matrixHeaders.forEach((h, i) =>
    doc.text(h, 40 + i * matrixColW, currentY + 7, {
      width: matrixColW,
      align: "center",
    }),
  );
  currentY += 22;

  // Data Rows
  const directions = ["Front", "Right", "Rear", "Left"];
  directions.forEach((dir, idx) => {
    const data = getDamageForDirection(dir);
    if (idx % 2 === 1) doc.rect(40, currentY, 515, 20).fill("#F9FAFB");
    doc.fillColor(COLORS.textDark).font("Helvetica").fontSize(9);

    doc.text(dir, 40, currentY + 6, { width: matrixColW, align: "center" });
    doc.text(String(data.hail), 40 + matrixColW, currentY + 6, {
      width: matrixColW,
      align: "center",
    });
    doc.text(String(data.wind), 40 + matrixColW * 2, currentY + 6, {
      width: matrixColW,
      align: "center",
    });
    doc.text(data.sidingDmg, 40 + matrixColW * 3, currentY + 6, {
      width: matrixColW,
      align: "center",
    });
    doc.text(data.gutterDmg, 40 + matrixColW * 4, currentY + 6, {
      width: matrixColW,
      align: "center",
    });
    doc.text(String(data.windowDmg), 40 + matrixColW * 5, currentY + 6, {
      width: matrixColW,
      align: "center",
    });

    currentY += 20;
  });
  doc
    .rect(40, currentY - 80, 515, 80)
    .strokeColor(COLORS.border)
    .lineWidth(0.5)
    .stroke();

  currentY += 30;

  // Helpers
  const getAccessoryCounts = (filterDir = null) => {
    const counts = {};
    gridItems.forEach((i) => {
      if (
        filterDir &&
        !i.zoneId.toLowerCase().includes(filterDir.toLowerCase())
      )
        return;

      const isAcc =
        i.subZoneId === "accessories" ||
        i.subZoneId === "roof-accessories" ||
        i.subZoneId === "exterior-accessories" ||
        i.subZoneId.includes("misc");

      if (!isAcc) return;

      const label =
        i.photos?.[0]?.tags?.itemLabel ||
        i.data?.name ||
        formatTitle(i.subZoneId);
      if (!label || label === "Accessories" || label === "Misc") return;

      const count = Number(
        i.photos?.[0]?.tags?.attributes?.count || i.photos?.length || 1,
      );
      counts[label] = (counts[label] || 0) + count;
    });
    return counts;
  };

  // 3. INVENTORY TOTALS (ALL AREAS)
  const getInventoryData = () => {
    const map = {};
    gridItems.forEach((item) => {
      const firstPhoto = item.photos?.[0];
      const a = firstPhoto?.tags?.attributes || {};

      const isAcc =
        item.subZoneId === "accessories" ||
        item.subZoneId === "roof-accessories" ||
        item.subZoneId === "exterior-accessories" ||
        item.subZoneId.includes("misc");

      if (!isAcc) return;

      const label =
        firstPhoto?.tags?.itemLabel ||
        item.data?.name ||
        formatTitle(item.subZoneId);
      if (!label || label === "Accessories" || label === "Misc") return;

      const material = a.material || a.frameMaterial || a.frameType || "-";
      let specs = "-";
      if (a.size) specs = `${a.size}"`;
      else if (a.width && a.height) specs = `${a.width}x${a.height}"`;
      else if (a.downspoutSize) specs = a.downspoutSize;

      const key = `${label}-${material}-${specs}`;
      if (!map[key]) {
        map[key] = {
          label,
          material: formatTitle(material),
          specs,
          total: 0,
          damaged: 0,
        };
      }

      item.photos.forEach((p) => {
        const pa = p.tags?.attributes || {};
        const count = Number(pa.count || 1);
        const dmgCount =
          pa.damaged === "yes" || (pa.damageTypes && pa.damageTypes.length > 0)
            ? Number(pa.damagedCount || 1)
            : 0;

        map[key].total += count;
        map[key].damaged += dmgCount;
      });
    });
    return Object.values(map).sort((a, b) => a.label.localeCompare(b.label));
  };

  const inventoryItems = getInventoryData();

  if (inventoryItems.length > 0) {
    doc
      .fillColor(COLORS.primary)
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("INVENTORY TOTALS (ALL AREAS)", 40, currentY);
    currentY += 18;

    const invHeaders = [
      "Item Description",
      "Material",
      "Size/Spec",
      "Total",
      "Dmg",
    ];
    const invWidths = [185, 100, 100, 65, 65];

    // Header
    doc.roundedRect(40, currentY, 515, 20, 2).fill(COLORS.surfaceLight);
    doc.fillColor(COLORS.primary).fontSize(9).font("Helvetica-Bold");
    let hX = 40;
    invHeaders.forEach((h, i) => {
      doc.text(h, hX, currentY + 6, { width: invWidths[i], align: "center" });
      hX += invWidths[i];
    });
    const invTableStartY = currentY;
    currentY += 20;

    doc.font("Helvetica").fontSize(8);
    inventoryItems.forEach((row, idx) => {
      if (idx % 2 === 1) doc.rect(40, currentY, 515, 18).fill("#F9FAFB");
      doc.fillColor(COLORS.textDark);

      let rX = 40;
      doc.text(row.label, rX + 5, currentY + 5, { width: invWidths[0] - 10 });
      rX += invWidths[0];
      doc.text(row.material, rX, currentY + 5, {
        width: invWidths[1],
        align: "center",
      });
      rX += invWidths[1];
      doc.text(row.specs, rX, currentY + 5, {
        width: invWidths[2],
        align: "center",
      });
      rX += invWidths[2];
      doc.text(String(row.total), rX, currentY + 5, {
        width: invWidths[3],
        align: "center",
      });
      rX += invWidths[3];
      doc.text(String(row.damaged), rX, currentY + 5, {
        width: invWidths[4],
        align: "center",
      });

      currentY += 18;
    });

    doc
      .rect(40, invTableStartY, 515, currentY - invTableStartY)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();

    currentY += 30;
  }

  // 4. DIRECTIONAL BREAKDOWN
  doc
    .fillColor(COLORS.primary)
    .fontSize(12)
    .font("Helvetica-Bold")
    .text("DIRECTIONAL BREAKDOWN", 40, currentY);
  currentY += 18;

  const miniW = 122;
  const miniGap = 9;

  // Calculate max height needed
  let maxHeight = 60; // Minimum height
  directions.forEach((dir) => {
    const counts = getAccessoryCounts(dir);
    const count = Object.keys(counts).length;
    const needed = 30 + (count || 1) * 15;
    if (needed > maxHeight) maxHeight = needed;
  });
  if (maxHeight > 250) maxHeight = 250; // Safety cap

  directions.forEach((dir, idx) => {
    const x = 40 + idx * (miniW + miniGap);
    const dirCounts = getAccessoryCounts(dir);
    const labels = Object.keys(dirCounts);

    doc
      .roundedRect(x, currentY, miniW, maxHeight, 2)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();
    doc.save();
    doc.roundedRect(x + 1, currentY + 1, miniW - 2, 18, 2).fill(COLORS.primary);
    doc.restore();

    doc
      .fillColor(COLORS.white)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(dir.toUpperCase(), x, currentY + 6, {
        width: miniW,
        align: "center",
      });

    let rowY = currentY + 25;
    if (labels.length === 0) {
      doc
        .fillColor(COLORS.textLight)
        .font("Helvetica")
        .fontSize(7)
        .text("None Identified", x + 5, rowY, {
          width: miniW - 10,
          align: "center",
        });
    } else {
      labels.forEach((label) => {
        if (rowY > currentY + maxHeight - 12) return;
        doc
          .fillColor(COLORS.textDark)
          .font("Helvetica-Bold")
          .fontSize(8)
          .text(dirCounts[label], x + 8, rowY);
        doc
          .fillColor(COLORS.textDark)
          .font("Helvetica")
          .fontSize(8)
          .text(label, x + 25, rowY, { width: miniW - 30, ellipsis: true });
        rowY += 14;
      });
    }
  });

  currentY += maxHeight + 30;

  // 5. DAMAGED LINE ITEM RECAP
  const getDamagedItemsList = () => {
    const map = {}; // Group by Label + Specs
    gridItems.forEach((item) => {
      const firstPhoto = item.photos?.[0];
      const a = firstPhoto?.tags?.attributes || {};

      const material = a.material || a.frameMaterial || a.frameType || "-";
      let specs = "-";
      if (a.width && a.height) specs = `${a.width}x${a.height}"`;
      else if (a.exposure) specs = `${a.exposure}" Exp`;
      else if (a.profile) specs = a.profile;
      else if (a.downspoutSize) specs = a.downspoutSize;
      else if (a.deckType) specs = a.deckType;
      else if (a.size) specs = `${a.size}"`;
      else if (a.gutterWidth) specs = `${a.gutterWidth}" Gut`;
      else if (a.pitch) specs = `${a.pitch}/12 Pit`;

      item.photos.forEach((p) => {
        const pa = p.tags?.attributes || {};
        const isDmg =
          pa.damaged === "yes" ||
          (pa.damageTypes && pa.damageTypes.length > 0) ||
          Number(pa.hailHits) > 0 ||
          Number(pa.windCreases) > 0;

        if (isDmg) {
          const label =
            firstPhoto?.tags?.itemLabel || formatTitle(item.subZoneId);
          const key = `${label}-${material}-${specs}`; // Group more specifically
          if (!map[key]) {
            map[key] = {
              label,
              material: formatTitle(material),
              specs,
              total: 0,
              damaged: 0,
            };
          }
          map[key].total += Number(pa.count || 1);
          map[key].damaged += Number(pa.damagedCount || 1);
        }
      });
    });
    return Object.values(map);
  };

  const damagedLineItems = getDamagedItemsList();

  if (damagedLineItems.length > 0) {
    // Check if enough room for header + 1 row (Approx 60 units)
    if (currentY > 750) {
      drawFooter(doc, pageNum++, job.claimnumber);
      doc.addPage();
      drawHeader(doc, reportDate, "standard");
      currentY = 90;
    }

    doc
      .fillColor(COLORS.primary)
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("DAMAGED LINE ITEM RECAP", 40, currentY);
    currentY += 18;

    const recapHeaders = [
      "Item Description",
      "Material",
      "Specs/Dims",
      "Tot Qty",
      "Dmg Qty",
    ];
    const colWidths = [185, 100, 100, 65, 65];

    // Header
    doc.roundedRect(40, currentY, 515, 20, 2).fill(COLORS.surfaceLight);
    doc.fillColor(COLORS.primary).fontSize(9).font("Helvetica-Bold");
    let hX = 40;
    recapHeaders.forEach((h, i) => {
      doc.text(h, hX, currentY + 6, { width: colWidths[i], align: "center" });
      hX += colWidths[i];
    });
    const tableHeaderY = currentY;
    currentY += 20;

    // Rows
    doc.font("Helvetica").fontSize(8);
    damagedLineItems.forEach((row, idx) => {
      // PAGINATION CHECK
      if (currentY > 780) {
        // Outline current page's table before leaving
        doc
          .rect(40, tableHeaderY, 515, currentY - tableHeaderY)
          .strokeColor(COLORS.border)
          .lineWidth(0.5)
          .stroke();

        drawFooter(doc, pageNum++, job.claimnumber);
        doc.addPage();
        drawHeader(doc, reportDate, "standard");
        currentY = 90;

        // Re-draw Header on new page
        doc.roundedRect(40, currentY, 515, 20, 2).fill(COLORS.surfaceLight);
        doc.fillColor(COLORS.primary).fontSize(9).font("Helvetica-Bold");
        let rhX = 40;
        recapHeaders.forEach((h, i) => {
          doc.text(h, rhX, currentY + 6, {
            width: colWidths[i],
            align: "center",
          });
          rhX += colWidths[i];
        });
        currentY += 20;
      }

      if (idx % 2 === 1) doc.rect(40, currentY, 515, 18).fill("#F9FAFB");
      doc.fillColor(COLORS.textDark);

      let rX = 40;
      doc.text(row.label, rX + 5, currentY + 5, { width: colWidths[0] - 10 });
      rX += colWidths[0];
      doc.text(row.material, rX, currentY + 5, {
        width: colWidths[1],
        align: "center",
      });
      rX += colWidths[1];
      doc.text(row.specs, rX, currentY + 5, {
        width: colWidths[2],
        align: "center",
      });
      rX += colWidths[2];
      doc.text(String(row.total), rX, currentY + 5, {
        width: colWidths[3],
        align: "center",
      });
      rX += colWidths[3];
      doc.text(String(row.damaged), rX, currentY + 5, {
        width: colWidths[4],
        align: "center",
      });

      currentY += 18;
    });

    // Final Outline
    doc
      .rect(40, tableHeaderY, 515, currentY - tableHeaderY)
      .strokeColor(COLORS.border)
      .lineWidth(0.5)
      .stroke();
  }

  // FORCE PAGE BREAK before Visual Logs
  drawFooter(doc, pageNum++, job.claimnumber);

  // --- PAGE 3: ROOF SKETCHES & SUPPLEMENTS ---
  if (job.roofSketches && job.roofSketches.length > 0) {
    doc.addPage();
    drawHeader(doc, reportDate, "visual-log");
    doc
      .fillColor(COLORS.primary)
      .fontSize(24)
      .font("Helvetica-Bold")
      .text("ROOF SKETCH & SUPPLEMENTS", 40, 90, { characterSpacing: 1 });
    doc.rect(40, 122, 515, 1).fill(COLORS.border);

    let sketchY = 145;
    for (const sketchUrl of job.roofSketches) {
      if (sketchY > 650) {
        drawFooter(doc, pageNum++, job.claimnumber);
        doc.addPage();
        drawHeader(doc, reportDate, "visual-log");
        sketchY = 100;
      }

      let buff = await fetchImageBuffer(sketchUrl);

      doc.save();
      doc.roundedRect(40, sketchY, 515, 300, 4).clip();
      if (buff) {
        doc.image(buff, 40, sketchY, {
          width: 515,
          height: 300,
          fit: [515, 300],
        });
      } else {
        doc.rect(40, sketchY, 515, 300).fill(COLORS.surfaceLight);
        doc
          .fillColor(COLORS.textLight)
          .text("SKETCH NOT LOADED", 40, sketchY + 140, {
            width: 515,
            align: "center",
          });
      }
      doc.restore();
      doc
        .roundedRect(40, sketchY, 515, 300, 4)
        .strokeColor(COLORS.border)
        .stroke();

      sketchY += 320;
    }
    drawFooter(doc, pageNum++, job.claimnumber);
  }

  // --- PAGE 3+: VISUAL LOGS ---
  const zonesGrouped = {};

  // Custom Mapping: Combine ladder-system and roof-actions into "roof-system"
  const ZONE_MAPPING = {
    "ladder-system": "roof-system",
    "roof-actions": "roof-system",
  };

  gridItems.forEach((item) => {
    // Determine the grouping key
    // Prefer invisible photo tag zone if available (fixing legacy status bleeding)
    const photoZoneId = item.photos?.[0]?.tags?.attributes?.zoneId;
    const rawKey = photoZoneId || item.zoneId;

    let key = ZONE_MAPPING[rawKey] || rawKey;

    if (!zonesGrouped[key]) zonesGrouped[key] = [];
    zonesGrouped[key].push(item);
  });

  // Define the strict order for the report sections
  const SECTION_ORDER = [
    "roof-system", // 1. System/Actions/Layers/Accessories
    "elevation-front", // 2. Front
    "slope-front",
    "elevation-right", // 3. Right
    "slope-right",
    "elevation-rear", // 4. Rear
    "slope-rear",
    "elevation-left", // 5. Left
    "slope-left",
    "interior",
  ];

  // Sort keys: Explicit order first, then alphabetical for anything else
  const sortedKeys = Object.keys(zonesGrouped).sort((a, b) => {
    const idxA = SECTION_ORDER.indexOf(a);
    const idxB = SECTION_ORDER.indexOf(b);

    // If both are in the explicit list, sort by index
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;

    // If only A is in list, A comes first
    if (idxA !== -1) return -1;

    // If only B is in list, B comes first
    if (idxB !== -1) return 1;

    // Otherwise alphabetical
    return a.localeCompare(b);
  });

  for (const zoneId of sortedKeys) {
    doc.addPage();
    drawHeader(doc, reportDate, "visual-log");
    let pageY = 90;

    // Special title handling for our new synthetic group
    let zTitle = "";
    if (zoneId === "roof-system") {
      zTitle = "Roof System";
    } else {
      zTitle = formatZoneTitle(zoneId);
    }

    doc
      .font("Helvetica-Bold")
      .fontSize(24)
      .fillColor(COLORS.primary)
      .text(`${zTitle} Visual Log`.toUpperCase(), 40, pageY, {
        characterSpacing: 1,
      });
    doc.rect(40, pageY + 32, 515, 1).fill(COLORS.border);
    pageY += 45;

    const colW = 250;
    const colGap = 15;
    let col = 0;
    let obsCount = 1;

    for (const item of zonesGrouped[zoneId]) {
      for (const photo of item.photos) {
        if (!photo.remoteUrl) continue;

        if (pageY + 320 > 790) {
          drawFooter(doc, pageNum++, job.claimnumber);
          doc.addPage();
          drawHeader(doc, reportDate, "visual-log");
          pageY = 90;
          doc
            .fillColor(COLORS.primary)
            .fontSize(10)
            .text(`${zTitle} (Cont.)`, 40, pageY);
          pageY += 30;
          col = 0;
        }

        const x = col === 0 ? 40 : 40 + colW + colGap;
        const currentY = pageY;

        let buff = await fetchImageBuffer(photo.remoteUrl);

        doc.save();
        doc.roundedRect(x, currentY, colW, 250, 3).clip();
        if (buff) {
          try {
            doc.image(buff, x, currentY, {
              width: colW,
              height: 250,
              fit: [colW, 250],
            });

            // HQ MARKUP OVERLAY
            const markup = photo.tags?.attributes?.markup;
            if (markup) {
              doc.image(markup, x, currentY, {
                width: colW,
                height: 250,
                fit: [colW, 250],
              });
            }
          } catch (e) {
            console.error("PDF Image Error", e.message);
          }
        } else {
          doc
            .rect(x, currentY, colW, 250)
            .fillAndStroke(COLORS.surfaceLight, COLORS.border);
          doc
            .fillColor(COLORS.textLight)
            .fontSize(10)
            .text("IMAGE DOWNLOAD PENDING", x, currentY + 110, {
              width: colW,
              align: "center",
            });
        }
        doc.restore();

        const textY = currentY + 260;
        doc.rect(x, textY + 2, 2, 40).fill(COLORS.secondary);
        doc
          .fillColor(COLORS.textLight)
          .fontSize(9)
          .font("Helvetica")
          .text(
            `OBSERVATION ${String(obsCount).padStart(2, "0")}`,
            x + 10,
            textY,
          );
        const title =
          photo.notes || item.data?.name || formatTitle(item.subZoneId);
        doc
          .fillColor(COLORS.textDark)
          .fontSize(12)
          .font("Helvetica")
          .text(title.toUpperCase(), x + 10, textY + 15, { width: colW - 15 });

        obsCount++;
        if (col === 1) {
          col = 0;
          pageY += 335;
        } else {
          col = 1;
        }
      }
    }
    drawFooter(doc, pageNum++, job.claimnumber);
  }

  doc.end();
}

module.exports = { generateReport };
