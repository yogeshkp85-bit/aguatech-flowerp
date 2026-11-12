import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { PRODUCT_TECH_PROFILES, ProductTechProfile } from './firstResponseService';

export class CatalogService {
  private static catalogsDir = path.resolve(__dirname, '../../assets/catalogs');

  /**
   * Ensure catalogs directory exists
   */
  private static ensureDir() {
    if (!fs.existsSync(this.catalogsDir)) {
      fs.mkdirSync(this.catalogsDir, { recursive: true });
    }
  }

  /**
   * Returns path to generated PDF catalog for the given category
   * Generates the PDF on the fly if not already created
   */
  public static async getCatalogPdfPath(categoryKey: string): Promise<string> {
    this.ensureDir();
    const profile = PRODUCT_TECH_PROFILES[categoryKey] || PRODUCT_TECH_PROFILES.GENERAL_MHE;
    const sanitizedKey = profile.categoryKey.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const filePath = path.join(this.catalogsDir, `Aguatech_${sanitizedKey}_Technical_Catalog.pdf`);

    // If exists and non-empty, reuse cached catalog
    if (fs.existsSync(filePath) && fs.statSync(filePath).size > 1000) {
      return filePath;
    }

    // Generate PDF catalog
    await this.generatePdfCatalog(profile, filePath);
    return filePath;
  }

  /**
   * Generate an executive industrial machinery technical brochure PDF
   */
  public static generatePdfCatalog(profile: ProductTechProfile, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40,
          info: {
            Title: `${profile.catalogTitle} — Aguatech Engineers`,
            Author: 'Aguatech Engineers Pvt. Ltd.',
            Subject: 'Industrial Material Handling Equipment Technical Specifications',
            Keywords: 'MHE, Goods Lift, Scissor Lift, Stacker, Aguatech, Pune'
          }
        });

        const stream = fs.createWriteStream(outputPath);
        doc.pipe(stream);

        // Header Background
        doc.rect(0, 0, doc.page.width, 110).fill('#071326');

        // Official AEPL Brand Logo Badge
        const logoCandidates = [
          path.resolve(__dirname, '../assets/aepl-logo.png'),
          path.resolve(__dirname, '../../src/assets/aepl-logo.png')
        ];
        const logoPath = logoCandidates.find((p) => fs.existsSync(p));
        let titleX = 40;
        if (logoPath) {
          doc.roundedRect(38, 22, 108, 56, 6).fill('#ffffff');
          doc.image(logoPath, 44, 27, { width: 96 });
          titleX = 158;
        }

        // Brand Title
        doc.fillColor('#ffffff').fontSize(logoPath ? 18 : 20).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD.', titleX, 25);
        doc.fillColor('#38bdf8').fontSize(9.5).font('Helvetica').text('Industrial Automation, Material Handling Solutions & Custom Machinery', titleX, 50);

        // Dealership Badges
        doc.fillColor('#fb923c').fontSize(8.5).font('Helvetica-Bold').text('OFFICIAL DEALER: DINGLI ACCESS PLATFORMS  |  DISTRIBUTOR: STAKON STACKERS', titleX, 68);
        doc.fillColor('#34d399').fontSize(8).font('Helvetica').text('ISO 9001:2015 Certified  •  125% Proof Load Tested  •  Works: Wagholi, Pune', titleX, 82);

        // Category Banner
        doc.rect(40, 125, doc.page.width - 80, 42).fill('#f1f5f9');
        doc.rect(40, 125, 4, 42).fill('#0284c7');
        doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text(profile.categoryLabel, 55, 133);
        doc.fillColor('#64748b').fontSize(9).font('Helvetica').text('Heavy-Duty Industrial Grade Material Handling System', 55, 151);

        // Key Products Listed
        let currentY = 180;
        doc.fillColor('#0369a1').fontSize(11).font('Helvetica-Bold').text('FEATURED MACHINERY & CONFIGURATIONS', 40, currentY);
        currentY += 16;

        profile.keyProductsListed.forEach((prod) => {
          doc.fillColor('#0f172a').fontSize(9.5).font('Helvetica-Bold').text(`• ${prod.title}`, 45, currentY);
          currentY += 12;
          doc.fillColor('#475569').fontSize(8.5).font('Helvetica').text(`   ${prod.specsHighlight}`, 45, currentY);
          currentY += 15;
        });

        // Technical Specifications Table
        currentY += 8;
        doc.fillColor('#0369a1').fontSize(11).font('Helvetica-Bold').text('STANDARD TECHNICAL SPECIFICATIONS', 40, currentY);
        currentY += 18;

        const specs = [
          ['Safe Working Load (SWL)', profile.standardSpecs.capacityRange],
          ['Lifting / Travel Range', profile.standardSpecs.liftHeightRange],
          ['Usable Footprint / Forks', profile.standardSpecs.platformDimensions],
          ['Power Unit & Drive', profile.standardSpecs.powerPack],
          ['Structural Steel Grade', profile.standardSpecs.structureGrade],
          ['Surface Treatment', profile.standardSpecs.finish]
        ];

        specs.forEach(([param, val], idx) => {
          const rowBg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
          doc.rect(40, currentY - 3, doc.page.width - 80, 18).fill(rowBg);
          doc.fillColor('#334155').fontSize(8.5).font('Helvetica-Bold').text(param, 45, currentY);
          doc.fillColor('#0f172a').fontSize(8.5).font('Helvetica').text(val, 200, currentY, { width: doc.page.width - 245 });
          currentY += 19;
        });

        // Safety Systems Box
        currentY += 8;
        doc.fillColor('#0369a1').fontSize(11).font('Helvetica-Bold').text('STANDARD SAFETY SYSTEMS & INTERLOCKS', 40, currentY);
        currentY += 16;

        profile.standardSpecs.safetyFeatures.forEach((feat) => {
          doc.fillColor('#166534').fontSize(8.5).font('Helvetica-Bold').text('✓', 45, currentY);
          doc.fillColor('#1e293b').fontSize(8.5).font('Helvetica').text(feat, 58, currentY, { width: doc.page.width - 100 });
          currentY += 14;
        });

        // Technical Questionnaire
        currentY += 10;
        doc.rect(40, currentY, doc.page.width - 80, 68).fill('#fefce8');
        doc.rect(40, currentY, 4, 68).fill('#eab308');
        doc.fillColor('#854d0e').fontSize(9.5).font('Helvetica-Bold').text('ENGINEERING QUALIFICATION CHECKLIST FOR CUSTOM QUOTATION:', 52, currentY + 8);
        doc.fillColor('#713f12').fontSize(8).font('Helvetica').text(
          'Please confirm your target load capacity, lift height, platform dimensions, power availability (415V 3-Phase vs 230V 1-Phase), and site delivery location to receive CAD GAD drawings and formal quotation within 2 hours.',
          52,
          currentY + 23,
          { width: doc.page.width - 110 }
        );

        // Footer Box
        const footerY = doc.page.height - 75;
        doc.rect(0, footerY, doc.page.width, 75).fill('#0f172a');
        doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text('AGUATECH ENGINEERS PVT. LTD. — HEAD OFFICE & WORKS', 40, footerY + 12);
        doc.fillColor('#94a3b8').fontSize(8).font('Helvetica').text(
          'M. No. 2/2109, Sarmane Wasti, More Corner, Near Rohan Abhilasha, Wagholi, Pune – 412207, MH, India.\nHelpline: +91-7030914657 / +91-7030914656 / +91-8956482548  |  Email: marketing@aguatech.in | aguatechengineers@gmail.com\nWebsite: www.aguatech.in  |  Certified Dingli & Stakon MHE Dealer',
          40,
          footerY + 27,
          { width: doc.page.width - 80 }
        );

        doc.end();

        stream.on('finish', () => resolve(outputPath));
        stream.on('error', (err) => reject(err));
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Pre-generate all core product catalog PDFs on system startup
   */
  public static async pregenerateAllCatalogs(): Promise<void> {
    this.ensureDir();
    const categories = Object.keys(PRODUCT_TECH_PROFILES);
    for (const cat of categories) {
      try {
        await this.getCatalogPdfPath(cat);
      } catch (err: any) {
        console.warn(`Catalog gen notice (${cat}):`, err.message);
      }
    }
    console.log(`📑 Pre-generated ${categories.length} Aguatech Technical PDF Catalogs.`);
  }
}

