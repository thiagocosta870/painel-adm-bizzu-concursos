const tamanhos = {
  sidebar: 'max-w-56',
  login: 'max-w-80',
  loading: 'max-w-96',
}

export default function BrandLogo({ variant = 'sidebar' }) {
  return (
    <div className={`brand-logo mx-auto w-full ${tamanhos[variant] ?? tamanhos.sidebar}`}>
      <img
        src="/logo_horizontal.png"
        alt="Bizzu Concursos"
        width={1536}
        height={1024}
        draggable={false}
        className="brand-logo__image object-contain"
      />
    </div>
  )
}
