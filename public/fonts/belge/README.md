# Katılım belgesi yazı tipleri

Belge PDF'lerine gömülen, sitenin yazı tipleriyle aynı aileden statik dosyalar (Türkçe karakterler için gerekli).

- Inter (Regular, SemiBold) — SIL Open Font License 1.1, https://github.com/rsms/inter
- Fraunces (Regular) — SIL Open Font License 1.1, https://github.com/undercasetype/Fraunces

Kaynak: Google Fonts.

Dosyalar fontTools ile Latin + Türkçe karakterlere (U+0020–017F, tırnak/tire/üç nokta vb.) küçültüldü ve
ipucu (hinting) ile düzen tabloları çıkarıldı; PDF'e olduğu gibi gömülür. Yeniden üretmek için:

    pyftsubset Inter-Regular.ttf --unicodes="U+0020-007E,U+00A0-00FF,U+0100-017F,U+2013-2014,U+2018-201E,U+2026" \
      --layout-features="" --no-hinting --drop-tables+=GSUB,GPOS,GDEF,STAT,DSIG --output-file=Inter-Regular.ttf
