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

  const packRef = useRef(null);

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

  return (
    <div className="text-white max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">{isEdit ? 'Edit Pin' : 'Create Pin'}</h1>

      <form onSubmit={handleSubmit} className="space-y-4" encType="multipart/form-data">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Label *</label>
            <input type="text" name="label" value={form.label} onChange={handleChange} required
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Price (TND) *</label>
            <input type="number" name="price" value={form.price} onChange={handleChange} min="0" step="0.5" required
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Thumbnail {!isEdit && '*'} </label>
            <input type="file" ref={thumbRef} accept="image/*" onChange={handleThumbnail}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 file:mr-3 file:rounded file:border-0 file:bg-pink-600 file:px-3 file:py-1 file:text-xs file:text-white" />
            {(thumbPreview || existingThumbnail) && (
              <div className="mt-2">
                <p className="text-xs text-zinc-500 mb-1">Preview:</p>
                <img src={thumbPreview || existingThumbnail} alt="thumb preview" className="w-20 h-20 rounded object-cover border border-zinc-700" />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Full Image {!isEdit && '*'} </label>
            <input type="file" ref={imgRef} accept="image/*" onChange={handleImg}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 file:mr-3 file:rounded file:border-0 file:bg-pink-600 file:px-3 file:py-1 file:text-xs file:text-white" />
            {(imgPreview || existingImg) && (
              <div className="mt-2">
                <p className="text-xs text-zinc-500 mb-1">Preview:</p>
                <img src={imgPreview || existingImg} alt="full preview" className="w-32 h-32 rounded object-cover border border-zinc-700" />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={3}
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" name="is_public" checked={form.is_public} onChange={handleChange} id="is_public"
              className="rounded border-zinc-700 bg-zinc-950 text-pink-600 focus:ring-pink-500" />
            <label htmlFor="is_public" className="text-sm">Public (visible in catalog)</label>
          </div>
          <div ref={packRef} className="relative">
            <label className="block text-sm text-zinc-400 mb-1">Pack</label>
            <input type="text" value={packSearch} onChange={(e) => { setPackSearch(e.target.value); setPackOpen(true); }}
              onFocus={() => setPackOpen(true)} placeholder="Search packs..."
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
            {form.pack_id && !packOpen && (
              <div className="absolute right-2 top-[34px] text-xs text-zinc-400 pointer-events-none">
                {packs.find((p) => p.id === Number(form.pack_id))?.name || ''}
              </div>
            )}
            {packOpen && (
              <div className="absolute z-20 w-full mt-1 rounded border border-zinc-700 bg-zinc-950 max-h-40 overflow-y-auto">
                <button type="button" onClick={() => { setForm({ ...form, pack_id: '' }); setPackSearch(''); setPackOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${!form.pack_id ? 'text-pink-400' : 'text-zinc-400'}`}>
                  No pack
                </button>
                {packs.filter((p) => !packSearch || p.name.toLowerCase().includes(packSearch.toLowerCase())).map((p) => (
                  <button key={p.id} type="button" onClick={() => { setForm({ ...form, pack_id: String(p.id) }); setPackSearch(p.name); setPackOpen(false); }}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${Number(form.pack_id) === p.id ? 'text-pink-400' : 'text-white'}`}>
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-zinc-400 mb-1">Tags</label>
            <div className="flex gap-2 mb-2">
              <input type="text" value={tagSearch} onChange={(e) => setTagSearch(e.target.value)} placeholder="Search tags..."
                className="flex-1 rounded border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-white outline-none focus:border-pink-500 placeholder-zinc-600" />
              {tagSearch.trim() && !tags.some((t) => t.name.toLowerCase() === tagSearch.trim().toLowerCase()) && (
                <button type="button" onClick={handleCreateTag} disabled={creatingTag}
                  className="rounded bg-pink-600 px-3 py-1.5 text-xs font-medium whitespace-nowrap hover:bg-pink-500 disabled:opacity-50">
                  {creatingTag ? '...' : '+ Create'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
              {tags.filter((t) => !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase())).map((tag) => (
                <button key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    selectedTags.includes(tag.id)
                      ? 'bg-pink-600 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}>
                  {tag.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={submitting}
            className="flex-1 rounded bg-pink-600 py-3 font-medium text-white hover:bg-pink-500 disabled:opacity-50">
            {submitting ? 'Saving...' : (isEdit ? 'Update Pin' : 'Create Pin')}
          </button>
          <button type="button" onClick={() => navigate('/admin/pins')}
            className="rounded border border-zinc-700 bg-zinc-900 px-6 py-3 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white">
            Cancel
          </button>
        </div>
      </form>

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
