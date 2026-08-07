import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createPin, updatePin, getAllTags, getAllPacks, getPinDetails, addTag, removeTag, getTagsByPin, createTag } from '../../api/pinApi';
import XPToast from '../../components/XPToast';

const CreatePin = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    label: '', price: '3', description: '', is_public: true, pack_id: '',
  });
  const [existingThumbnail, setExistingThumbnail] = useState('');
  const [existingImg, setExistingImg] = useState('');
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [imgFile, setImgFile] = useState(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [imgPreview, setImgPreview] = useState('');
  const [packs, setPacks] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagSearch, setTagSearch] = useState('');
  const [packSearch, setPackSearch] = useState('');
  const [packOpen, setPackOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [creatingTag, setCreatingTag] = useState(false);

  const thumbRef = useRef(null);
  const imgRef = useRef(null);
  const packRef = useRef(null);

  useEffect(() => {
    getAllPacks().then((res) => setPacks(res.data || [])).catch(() => {});
    getAllTags().then((res) => setTags(res.data || [])).catch(() => {});
    if (isEdit) {
      getPinDetails(id).then((res) => {
        const pin = res.data;
        setForm({
          label: pin.label || '',
          price: pin.price || '',
          description: pin.description || '',
          is_public: pin.is_public,
          pack_id: pin.pack_id || '',
        });
        setExistingThumbnail(pin.thumbnail || '');
        setExistingImg(pin.img || '');
      }).catch(() => navigate('/admin/pins'));
      getTagsByPin(id).then((res) => setSelectedTags((res.data || []).map((t) => t.id))).catch(() => {});
    }
  }, [id, isEdit]);

  useEffect(() => {
    const handleClick = (e) => {
      if (packRef.current && !packRef.current.contains(e.target)) setPackOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  const handleThumbnail = (e) => {
    const file = e.target.files[0];
    if (file) {
      setThumbnailFile(file);
      setThumbPreview(URL.createObjectURL(file));
    }
  };

  const handleImg = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImgFile(file);
      setImgPreview(URL.createObjectURL(file));
    }
  };

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handleCreateTag = async () => {
    const name = tagSearch.trim();
    if (!name || creatingTag) return;
    setCreatingTag(true);
    try {
      const res = await createTag(name);
      const newTag = res.data;
      setTags((prev) => [...prev, newTag]);
      setSelectedTags((prev) => [...prev, newTag.id]);
      setTagSearch('');
    } catch {}
    setCreatingTag(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);

    if (!form.label || !form.price) {
      setToast({ title: 'Error', message: 'Label and price are required.', variant: 'error' });
      return;
    }

    if (!isEdit && !thumbnailFile && !existingThumbnail) {
      setToast({ title: 'Error', message: 'Please select a thumbnail image.', variant: 'error' });
      return;
    }
    if (!isEdit && !imgFile && !existingImg) {
      setToast({ title: 'Error', message: 'Please select a full image.', variant: 'error' });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('label', form.label);
      formData.append('price', form.price);
      formData.append('description', form.description || '');
      formData.append('is_public', form.is_public);
      formData.append('pack_id', form.pack_id || '');

      if (thumbnailFile) {
        formData.append('thumbnail', thumbnailFile);
      } else if (isEdit) {
        formData.append('thumbnail', existingThumbnail);
      }

      if (imgFile) {
        formData.append('img', imgFile);
      } else if (isEdit) {
        formData.append('img', existingImg);
      }

      if (isEdit) {
        await updatePin(id, formData);
        const currentTags = await getTagsByPin(id);
        const currentTagIds = (currentTags.data || []).map((t) => t.id);
        for (const tagId of currentTagIds) {
          if (!selectedTags.includes(tagId)) await removeTag(id, tagId);
        }
        for (const tagId of selectedTags) {
          if (!currentTagIds.includes(tagId)) await addTag(id, tagId);
        }
      } else {
        const res = await createPin(formData);
        const newPin = res.data;
        for (const tagId of selectedTags) {
          await addTag(newPin.id, tagId);
        }
      }
      navigate('/admin/pins');
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to save pin.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPack = packs.find((p) => p.id === Number(form.pack_id));

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '0 0 6px' }}>
        <h1 style={{ fontSize: '15px', fontWeight: 'bold' }}>{isEdit ? 'Edit Pin' : 'Create Pin'}</h1>
      </div>

      <div className="xp-viewport" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px' }}>
        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div className="xp-section">
            <div className="xp-section-title">Details</div>

            <div className="field-row-stacked">
              <label>Label *</label>
              <input type="text" name="label" value={form.label} onChange={handleChange} required />
            </div>

            <div className="field-row-stacked">
              <label>Price (TND) *</label>
              <input type="number" name="price" value={form.price} onChange={handleChange} min="0" step="0.5" required />
            </div>

            <div className="field-row-stacked">
              <label>Thumbnail {!isEdit && '*'}</label>
              <input type="file" ref={thumbRef} accept="image/*" onChange={handleThumbnail} style={{ padding: '2px' }} />
              {(thumbPreview || existingThumbnail) && (
                <div style={{ marginTop: '4px' }}>
                  <img src={thumbPreview || existingThumbnail} alt="thumb preview"
                    style={{ width: '64px', height: '64px', objectFit: 'cover', border: '1px solid #aca899', background: '#fff' }} />
                </div>
              )}
            </div>

            <div className="field-row-stacked">
              <label>Full Image {!isEdit && '*'}</label>
              <input type="file" ref={imgRef} accept="image/*" onChange={handleImg} style={{ padding: '2px' }} />
              {(imgPreview || existingImg) && (
                <div style={{ marginTop: '4px' }}>
                  <img src={imgPreview || existingImg} alt="full preview"
                    style={{ width: '96px', height: '96px', objectFit: 'cover', border: '1px solid #aca899', background: '#fff' }} />
                </div>
              )}
            </div>

            <div className="field-row-stacked">
              <label>Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
            </div>

            <div className="field-row-stacked">
              <label style={{ marginBottom: '2px', cursor: 'pointer' }}>
                <input type="checkbox" name="is_public" checked={form.is_public} onChange={handleChange} id="is_public"
                  style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                <span style={{ fontSize: '11px' }}>Public (visible in catalog)</span>
              </label>
            </div>
          </div>

          <div className="xp-section">
            <div className="xp-section-title">Pack &amp; Tags</div>

            <div className="field-row-stacked">
              <label>Pack</label>
              <div ref={packRef} style={{ position: 'relative' }}>
                <button type="button" className={`loc-field ${form.pack_id ? '' : 'loc-disabled'}`}
                  onClick={() => setPackOpen(!packOpen)}>
                  {selectedPack?.name || 'No pack'}
                </button>
                {packOpen && (
                  <div className="loc-menu" style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, right: 0, marginTop: '2px' }}>
                    <input type="text" value={packSearch} onChange={(e) => setPackSearch(e.target.value)}
                      placeholder="Search packs..." style={{ width: '100%', marginBottom: '2px', boxSizing: 'border-box' }} />
                    <button type="button" onClick={() => { setForm({ ...form, pack_id: '' }); setPackSearch(''); setPackOpen(false); }}
                      className={`loc-item ${!form.pack_id ? 'loc-item-selected' : ''}`}>
                      No pack
                    </button>
                    {packs.filter((p) => !packSearch || p.name.toLowerCase().includes(packSearch.toLowerCase())).map((p) => (
                      <button key={p.id} type="button"
                        onClick={() => { setForm({ ...form, pack_id: String(p.id) }); setPackSearch(''); setPackOpen(false); }}
                        className={`loc-item ${Number(form.pack_id) === p.id ? 'loc-item-selected' : ''}`}>
                        {p.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="field-row-stacked">
              <label>Tags</label>
              <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
                <input type="text" value={tagSearch} onChange={(e) => setTagSearch(e.target.value)}
                  placeholder="Search tags..." style={{ flex: 1, minWidth: 0 }} />
                {tagSearch.trim() && !tags.some((t) => t.name.toLowerCase() === tagSearch.trim().toLowerCase()) && (
                  <button type="button" onClick={handleCreateTag} disabled={creatingTag} className="xp-btn">
                    {creatingTag ? '...' : '+ Create'}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap" style={{ gap: '4px', maxHeight: '10rem', overflowY: 'auto', paddingTop: '2px' }}>
                {tags.filter((t) => !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase())).map((tag) => (
                  <button key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                    className={`xp-chip ${selectedTags.includes(tag.id) ? 'xp-chip-selected' : ''}`}>
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button type="submit" disabled={submitting} className="xp-btn">
              {submitting ? 'Saving...' : (isEdit ? 'Update Pin' : 'Create Pin')}
            </button>
            <button type="button" onClick={() => navigate('/admin/pins')} className="xp-btn">Cancel</button>
          </div>
        </form>
      </div>

      {toast && (
        <XPToast
          title={toast.title}
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default CreatePin;
