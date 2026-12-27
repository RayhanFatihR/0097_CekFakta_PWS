const { Op } = require('sequelize');
const {
  FactCheckRequest,
  NewsCategory,
  User,
  AiVerificationResult,
} = require('../models');
const { analyzeClaimWithGemini } = require('../services/geminiService');

const ALLOWED_STATUSES = ['BELUM_TERVERIFIKASI', 'FAKTA', 'HOAKS', 'DISINFORMASI'];

const listClaims = async (req, res, next) => {
  try {
    const { status, categoryId, q } = req.query;
    const where = {};

    if (status && ALLOWED_STATUSES.includes(String(status))) {
      where.status = String(status);
    }
    if (categoryId && !Number.isNaN(Number(categoryId))) {
      where.categoryId = Number(categoryId);
    }
    if (q && String(q).trim()) {
      const keyword = `%${String(q).trim()}%`;
      where[Op.or] = [
        { title: { [Op.iLike]: keyword } },
        { claimText: { [Op.iLike]: keyword } },
      ];
    }

    const claims = await FactCheckRequest.findAll({
      where,
      include: [
        { model: NewsCategory, as: 'category', attributes: ['id', 'name'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'role'] },
        { model: AiVerificationResult, as: 'verificationResult' },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({
      success: true,
      data: claims,
    });
  } catch (error) {
    next(error);
  }
};

const getClaimById = async (req, res, next) => {
  try {
    const claim = await FactCheckRequest.findByPk(req.params.id, {
      include: [
        { model: NewsCategory, as: 'category', attributes: ['id', 'name', 'description'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'role'] },
        { model: AiVerificationResult, as: 'verificationResult' },
      ],
    });

    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Klaim tidak ditemukan',
      });
    }

    return res.status(200).json({ success: true, data: claim });
  } catch (error) {
    next(error);
  }
};

const createClaim = async (req, res, next) => {
  try {
    const { title, claimText, sourceUrl, categoryId } = req.body;

    if (!title || !claimText || !categoryId) {
      return res.status(400).json({
        success: false,
        message: 'Judul, isi klaim, dan kategori wajib diisi',
      });
    }

    const category = await NewsCategory.findByPk(Number(categoryId));
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    const screenshotUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const trimmedTitle = String(title).trim();
    const trimmedClaimText = String(claimText).trim();
    const trimmedSourceUrl = sourceUrl ? String(sourceUrl).trim() : null;

    const claim = await FactCheckRequest.create({
      userId: req.user.id,
      categoryId: category.id,
      title: trimmedTitle,
      claimText: trimmedClaimText,
      sourceUrl: trimmedSourceUrl,
      screenshotUrl,
      status: 'BELUM_TERVERIFIKASI',
    });

    const aiDraft = await analyzeClaimWithGemini({
      title: trimmedTitle,
      claimText: trimmedClaimText,
      sourceUrl: trimmedSourceUrl,
      categoryName: category.name,
    });

    if (aiDraft) {
      await AiVerificationResult.create({
        requestId: claim.id,
        ...aiDraft,
      });
    }

    const created = await FactCheckRequest.findByPk(claim.id, {
      include: [
        { model: NewsCategory, as: 'category', attributes: ['id', 'name'] },
        { model: AiVerificationResult, as: 'verificationResult' },
      ],
    });

    return res.status(201).json({
      success: true,
      message: 'Klaim berhasil diajukan untuk diverifikasi',
      data: created,
    });
  } catch (error) {
    next(error);
  }
};

const updateClaimStatus = async (req, res, next) => {
  try {
    const { status, verdict, confidenceScore, explanation, references } = req.body;

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status verifikasi tidak valid',
      });
    }

    let parsedConfidence = null;
    if (confidenceScore !== undefined && confidenceScore !== null) {
      const num = Number(confidenceScore);
      if (Number.isNaN(num) || num < 0 || num > 1) {
        return res.status(400).json({
          success: false,
          message: 'confidenceScore harus berupa angka antara 0 dan 1',
        });
      }
      parsedConfidence = num;
    }

    const claim = await FactCheckRequest.findByPk(req.params.id, {
      include: [{ model: NewsCategory, as: 'category', attributes: ['id', 'name'] }],
    });
    if (!claim) {
      return res.status(404).json({
        success: false,
        message: 'Klaim tidak ditemukan',
      });
    }

    claim.status = status;
    await claim.save();

    const existingResult = await AiVerificationResult.findOne({
      where: { requestId: claim.id },
    });

    let payload = null;
    if (explanation) {
      payload = {
        verdict: verdict || (status === 'BELUM_TERVERIFIKASI' ? 'PERLU_KONTEKS' : status),
        confidenceScore: parsedConfidence,
        explanation: String(explanation).trim(),
        referencesJson: Array.isArray(references) ? references : null,
        verifiedByAdmin: true,
      };
    } else {
      const aiResult = await analyzeClaimWithGemini({
        title: claim.title,
        claimText: claim.claimText,
        sourceUrl: claim.sourceUrl,
        categoryName: claim.category?.name,
      });

      if (aiResult || existingResult) {
        payload = {
          verdict:
            verdict ||
            (status === 'BELUM_TERVERIFIKASI' ? 'PERLU_KONTEKS' : status),
          confidenceScore:
            parsedConfidence !== null
              ? parsedConfidence
              : (aiResult?.confidenceScore ?? existingResult?.confidenceScore ?? null),
          explanation:
            aiResult?.explanation ||
            existingResult?.explanation ||
            'Diverifikasi oleh admin.',
          referencesJson: Array.isArray(references)
            ? references
            : (aiResult?.referencesJson ?? existingResult?.referencesJson ?? null),
          verifiedByAdmin: true,
        };
      }
    }

    if (payload) {
      if (existingResult) {
        await existingResult.update(payload);
      } else {
        await AiVerificationResult.create({
          requestId: claim.id,
          ...payload,
        });
      }
    }

    const updated = await FactCheckRequest.findByPk(claim.id, {
      include: [
        { model: NewsCategory, as: 'category', attributes: ['id', 'name'] },
        { model: AiVerificationResult, as: 'verificationResult' },
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Status klaim berhasil diperbarui',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

const listMyClaims = async (req, res, next) => {
  try {
    const claims = await FactCheckRequest.findAll({
      where: { userId: req.user.id },
      include: [
        { model: NewsCategory, as: 'category', attributes: ['id', 'name'] },
        { model: AiVerificationResult, as: 'verificationResult' },
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({ success: true, data: claims });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listClaims,
  listMyClaims,
  getClaimById,
  createClaim,
  updateClaimStatus,
};