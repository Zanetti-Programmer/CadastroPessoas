(function () {
    'use strict';

    // ── Helpers de máscara ────────────────────────────────────────────────────
    function mascararTelefone(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 11);
        if (!v.length) return '';
        if (v.length <= 2)  return '(' + v;
        if (v.length <= 6)  return '(' + v.substring(0, 2) + ') ' + v.substring(2);
        if (v.length <= 10) return '(' + v.substring(0, 2) + ') ' + v.substring(2, 6) + '-' + v.substring(6);
        return '(' + v.substring(0, 2) + ') ' + v.substring(2, 7) + '-' + v.substring(7);
    }

    function mascararCpf(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 11);
        if (v.length <= 3) return v;
        if (v.length <= 6) return v.substring(0, 3) + '.' + v.substring(3);
        if (v.length <= 9) return v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6);
        return v.substring(0, 3) + '.' + v.substring(3, 6) + '.' + v.substring(6, 9) + '-' + v.substring(9);
    }

    function mascararCep(v) {
        v = (v || '').replace(/\D/g, '').substring(0, 8);
        if (v.length <= 5) return v;
        return v.substring(0, 5) + '-' + v.substring(5);
    }

    function validarCpf(v) {
        v = (v || '').replace(/\D/g, '');
        if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false;
        var soma = 0, r, i;
        for (i = 0; i < 9; i++) soma += parseInt(v[i]) * (10 - i);
        r = (soma * 10) % 11; if (r >= 10) r = 0;
        if (r !== parseInt(v[9])) return false;
        soma = 0;
        for (i = 0; i < 10; i++) soma += parseInt(v[i]) * (11 - i);
        r = (soma * 10) % 11; if (r >= 10) r = 0;
        return r === parseInt(v[10]);
    }

    // ── Custom bindings de máscara ─────────────────────────────────────────────
    function criarMaskBinding(fn) {
        return {
            init: function (el, acc) {
                var obs = acc();
                if (obs()) { var m = fn(obs()); el.value = m; obs(m); }
                ko.utils.registerEventHandler(el, 'input', function () {
                    var m = fn(el.value); el.value = m; obs(m);
                });
            },
            update: function (el, acc) {
                var v = fn(ko.unwrap(acc()) || '');
                if (el.value !== v) el.value = v;
            }
        };
    }
    ko.bindingHandlers.phoneMask = criarMaskBinding(mascararTelefone);
    ko.bindingHandlers.cpfMask   = criarMaskBinding(mascararCpf);
    ko.bindingHandlers.cepMask   = criarMaskBinding(mascararCep);

    // ── Toast ──────────────────────────────────────────────────────────────────
    function toast(msg, tipo, acao) {
        tipo = tipo || 'success';
        var id = 'toast-' + Date.now();
        var icone = tipo === 'success' ? '&#10003;' : tipo === 'warning' ? '&#9888;' : '&#10007;';
        var btnHtml = acao
            ? '<button type="button" class="btn btn-sm btn-light ms-2 py-0" id="' + id + '-undo">' + acao.label + '</button>'
            : '';
        var html = '<div id="' + id + '" class="toast align-items-center text-bg-' + tipo + ' border-0" role="alert" aria-live="assertive" aria-atomic="true">' +
            '<div class="d-flex"><div class="toast-body fw-medium">' + icone + '&nbsp;&nbsp;' + msg + btnHtml + '</div>' +
            '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button></div></div>';
        document.getElementById('toastContainer').insertAdjacentHTML('beforeend', html);
        var el = document.getElementById(id);
        var t = new bootstrap.Toast(el, { delay: acao ? 5000 : 3500 });
        if (acao) {
            document.getElementById(id + '-undo').addEventListener('click', function () {
                t.hide();
                acao.callback();
            });
        }
        t.show();
        el.addEventListener('hidden.bs.toast', function () { el.remove(); });
    }

    // ── Modal de confirmação ───────────────────────────────────────────────────
    function confirmar(msg) {
        return new Promise(function (resolve) {
            var el = document.getElementById('modalConfirmar');
            document.getElementById('modalConfirmarTexto').textContent = msg;
            var modal = new bootstrap.Modal(el);
            var sim = document.getElementById('modalConfirmarSim');
            var nao = document.getElementById('modalConfirmarNao');
            var resolvido = false;
            function finalizar(valor) {
                if (resolvido) return;
                resolvido = true;
                sim.removeEventListener('click', onSim);
                nao.removeEventListener('click', onNao);
                modal.hide();
                resolve(valor);
            }
            function onSim() { finalizar(true); }
            function onNao() { finalizar(false); }
            el.addEventListener('hidden.bs.modal', function () { finalizar(false); }, { once: true });
            sim.addEventListener('click', onSim);
            nao.addEventListener('click', onNao);
            modal.show();
        });
    }

    // ── Avatar helpers ────────────────────────────────────────────────────────
    var AVATAR_CORES = ['#4f7be0','#e05c4f','#4fae6e','#e0974f','#9b4fe0','#4fb9e0','#e04fb3','#5a6370'];

    function avatarCor(nome) {
        var hash = 0;
        for (var i = 0; i < (nome || '').length; i++)
            hash = (nome.charCodeAt(i) + ((hash << 5) - hash)) | 0;
        return AVATAR_CORES[Math.abs(hash) % AVATAR_CORES.length];
    }

    function avatarIniciais(nome) {
        var partes = (nome || '').trim().split(/\s+/);
        if (partes.length >= 2) return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
        return (nome || '').substring(0, 2).toUpperCase();
    }

    // ── ViewModel ─────────────────────────────────────────────────────────────
    function PessoasViewModel() {
        var self = this;

        // Estado geral
        self.pessoas           = ko.observableArray([]);
        self.carregando        = ko.observable(true);
        self.salvando          = ko.observable(false);
        self.salvoRecente      = ko.observable(false);
        self.buscandoCep       = ko.observable(false);
        self.exibirFormulario  = ko.observable(false);
        self.pessoaSelecionada = ko.observable(null);
        self.enderecoExpandido = ko.observable(false);

        // Estados de animação de linha
        self.idEditando    = ko.observable(null);
        self.idUltimoSalvo = ko.observable(null);
        self.idExcluindo   = ko.observable(null);

        // Busca com debounce de 300ms
        self.termoBuscaRaw = ko.observable('');
        self.termoBusca    = ko.observable('');
        var _debounceTimer = null;
        self.termoBuscaRaw.subscribe(function (v) {
            clearTimeout(_debounceTimer);
            _debounceTimer = setTimeout(function () { self.termoBusca(v); }, 300);
        });

        // Paginação
        self.paginaAtual    = ko.observable(1);
        self.itensPorPagina = ko.observable(10);

        // Ordenação
        self.sortCampo = ko.observable('nome');
        self.sortAsc   = ko.observable(true);

        // Formulário
        self.form = {
            id: ko.observable(null),
            nome: ko.observable(''),          email: ko.observable(''),
            dataNascimento: ko.observable(''), cpf: ko.observable(''),
            telefone: ko.observable(''),
            cep: ko.observable(''),           logradouro: ko.observable(''),
            numero: ko.observable(''),        complemento: ko.observable(''),
            bairro: ko.observable(''),        cidade: ko.observable(''),
            uf: ko.observable(''),            observacoes: ko.observable('')
        };

        self.erros = {
            nome: ko.observable(''), email: ko.observable(''),
            dataNascimento: ko.observable(''), cpf: ko.observable('')
        };

        // Rastreia quais campos foram tocados (blur) — is-valid apenas após interação
        self.touched = {
            nome: ko.observable(false), email: ko.observable(false),
            dataNascimento: ko.observable(false), cpf: ko.observable(false)
        };

        self._original = {};

        // ── Auto-busca de CEP ao completar 8 dígitos ──────────────────────────
        self.form.cep.subscribe(function (v) {
            if ((v || '').replace(/\D/g, '').length === 8 && !self.buscandoCep()) {
                self.buscarCep();
            }
        });

        // ── Computados ────────────────────────────────────────────────────────
        self.tituloFormulario = ko.computed(function () {
            return self.form.id() ? 'Editar Pessoa' : 'Nova Pessoa';
        });

        self.idadePreview = ko.computed(function () {
            var d = self.form.dataNascimento();
            if (!d) return '';
            var idade = self.calcularIdade(d);
            return (!isNaN(idade) && idade >= 0 && idade <= 150) ? idade + ' anos' : '';
        });

        self.emailStatus = ko.computed(function () {
            var v = self.form.email();
            if (!v) return '';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'valido' : 'invalido';
        });

        self.cpfStatus = ko.computed(function () {
            var v = self.form.cpf();
            if (!v) return '';
            return validarCpf(v) ? 'valido' : 'invalido';
        });

        // Atributo max para o campo de data (hoje − 18 anos)
        self.dataMaxNascimento = ko.computed(function () {
            var d = new Date();
            d.setFullYear(d.getFullYear() - 18);
            return d.toISOString().substring(0, 10);
        });

        self.formSujo = ko.computed(function () {
            if (!self.form.id()) {
                return !!(self.form.nome() || self.form.email() || self.form.dataNascimento());
            }
            return self.form.nome()           !== (self._original.nome           || '') ||
                   self.form.email()          !== (self._original.email          || '') ||
                   self.form.dataNascimento() !== (self._original.dataNascimento || '') ||
                   self.form.cpf()            !== (self._original.cpf            || '') ||
                   self.form.telefone()       !== (self._original.telefone       || '');
        });

        var pessoasOrdenadas = ko.computed(function () {
            var termo = (self.termoBusca() || '').toLowerCase().trim();
            var lista = termo
                ? self.pessoas().filter(function (p) {
                    return p.nome.toLowerCase().indexOf(termo) !== -1 ||
                           p.email.toLowerCase().indexOf(termo) !== -1;
                })
                : self.pessoas().slice();

            var campo = self.sortCampo(), asc = self.sortAsc();
            lista.sort(function (a, b) {
                var va = (a[campo] || '').toString().toLowerCase();
                var vb = (b[campo] || '').toString().toLowerCase();
                if (campo === 'dataNascimento') { va = a[campo] || ''; vb = b[campo] || ''; }
                return asc ? va.localeCompare(vb) : vb.localeCompare(va);
            });
            return lista;
        });

        self.termoBusca.subscribe(function () { self.paginaAtual(1); });
        self.sortCampo.subscribe(function ()  { self.paginaAtual(1); });

        self.totalRegistros = ko.computed(function () { return pessoasOrdenadas().length; });
        self.totalPaginas   = ko.computed(function () {
            return Math.max(1, Math.ceil(self.totalRegistros() / self.itensPorPagina()));
        });

        self.pessoasPaginadas = ko.computed(function () {
            var inicio = (self.paginaAtual() - 1) * self.itensPorPagina();
            return pessoasOrdenadas().slice(inicio, inicio + self.itensPorPagina());
        });

        self.paginas = ko.computed(function () {
            var lista = [], total = self.totalPaginas(), atual = self.paginaAtual();
            var inicio = Math.max(1, atual - 2), fim = Math.min(total, atual + 2);
            for (var i = inicio; i <= fim; i++) lista.push(i);
            return lista;
        });

        // ── Utilitários ──────────────────────────────────────────────────────
        self.formatarTelefone = function (v) { return mascararTelefone(v) || '—'; };
        self.formatarCpf      = function (v) { return mascararCpf(v) || '—'; };
        self.formatarCep      = function (v) { return mascararCep(v) || '—'; };

        self.formatarData = function (valor) {
            if (!valor) return '';
            return new Date(valor.substring(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR');
        };

        self.calcularIdade = function (v) {
            if (!v) return NaN;
            var hoje = new Date(), nasc = new Date(v.substring(0, 10) + 'T00:00:00');
            var idade = hoje.getFullYear() - nasc.getFullYear();
            var m = hoje.getMonth() - nasc.getMonth();
            if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
            return idade;
        };

        self.iconeSort = function (campo) {
            if (self.sortCampo() !== campo) return ' ⇅';
            return self.sortAsc() ? ' ▲' : ' ▼';
        };

        self.ordenarPor = function (campo) {
            if (self.sortCampo() === campo) self.sortAsc(!self.sortAsc());
            else { self.sortCampo(campo); self.sortAsc(true); }
        };

        self.irParaPagina   = function (p) { if (p >= 1 && p <= self.totalPaginas()) self.paginaAtual(p); };
        self.paginaAnterior = function ()  { self.irParaPagina(self.paginaAtual() - 1); };
        self.proximaPagina  = function ()  { self.irParaPagina(self.paginaAtual() + 1); };

        self.avatarCor      = avatarCor;
        self.avatarIniciais = avatarIniciais;

        self.idadeBadgeClasse = function (v) {
            var idade = self.calcularIdade(v);
            if (isNaN(idade)) return 'bg-secondary';
            if (idade <= 40) return 'bg-success';
            if (idade <= 60) return 'bg-warning text-dark';
            return 'bg-info';
        };

        self.toggleEndereco = function () {
            self.enderecoExpandido(!self.enderecoExpandido());
        };

        // ── Validação por campo (dispara no blur) ─────────────────────────────
        self.validarCampo = function (campo) {
            self.touched[campo](true);
            if (campo === 'nome') {
                self.erros.nome(
                    !self.form.nome() || self.form.nome().trim().length < 2
                        ? 'Nome deve ter pelo menos 2 caracteres.' : '');
            } else if (campo === 'email') {
                self.erros.email(
                    !self.form.email() ? 'E-mail é obrigatório.'
                        : self.emailStatus() !== 'valido' ? 'Informe um e-mail válido.' : '');
            } else if (campo === 'dataNascimento') {
                if (!self.form.dataNascimento()) {
                    self.erros.dataNascimento('Data de nascimento é obrigatória.');
                } else if (self.calcularIdade(self.form.dataNascimento()) < 18) {
                    self.erros.dataNascimento('A pessoa deve ter pelo menos 18 anos.');
                } else {
                    self.erros.dataNascimento('');
                }
            } else if (campo === 'cpf') {
                self.erros.cpf(
                    self.form.cpf() && self.cpfStatus() !== 'valido' ? 'CPF inválido.' : '');
            }
        };

        // ── Validação completa (submit) ────────────────────────────────────────
        self.validarForm = function () {
            // Marcar todos os campos como tocados para exibir erros
            Object.keys(self.touched).forEach(function (k) { self.touched[k](true); });

            self.erros.nome(''); self.erros.email('');
            self.erros.dataNascimento(''); self.erros.cpf('');
            var ok = true;

            if (!self.form.nome() || self.form.nome().trim().length < 2) {
                self.erros.nome('Nome deve ter pelo menos 2 caracteres.'); ok = false;
            }
            if (self.emailStatus() !== 'valido') {
                self.erros.email(!self.form.email() ? 'E-mail é obrigatório.' : 'Informe um e-mail válido.');
                ok = false;
            }
            if (!self.form.dataNascimento()) {
                self.erros.dataNascimento('Data de nascimento é obrigatória.'); ok = false;
            } else if (self.calcularIdade(self.form.dataNascimento()) < 18) {
                self.erros.dataNascimento('A pessoa deve ter pelo menos 18 anos.'); ok = false;
            }
            if (self.form.cpf() && self.cpfStatus() !== 'valido') {
                self.erros.cpf('CPF inválido.'); ok = false;
            }
            return ok;
        };

        // ── Mapear erro do servidor para o campo correto ───────────────────────
        function tratarErroServidor(msg) {
            var lower = (msg || '').toLowerCase();
            if (lower.indexOf('e-mail') !== -1 || lower.indexOf('email') !== -1) {
                self.erros.email(msg);
                self.touched.email(true);
            } else if (lower.indexOf('cpf') !== -1) {
                self.erros.cpf(msg);
                self.touched.cpf(true);
            } else {
                toast(msg, 'danger');
            }
        }

        // ── CRUD ─────────────────────────────────────────────────────────────
        self.carregar = function () {
            self.carregando(true);
            fetch('/api/pessoas')
                .then(function (r) { return r.json(); })
                .then(function (d) { self.pessoas(d); self.carregando(false); })
                .catch(function () { toast('Erro ao carregar os dados.', 'danger'); self.carregando(false); });
        };

        self.novoCadastro = function () {
            self.limparForm();
            self.exibirFormulario(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(function () {
                var el = document.querySelector('[data-focus]');
                if (el) el.focus();
            }, 250);
        };

        self.editar = function (pessoa) {
            self.form.id(pessoa.id);
            self.form.nome(pessoa.nome);
            self.form.email(pessoa.email);
            self.form.dataNascimento(pessoa.dataNascimento ? pessoa.dataNascimento.substring(0, 10) : '');
            self.form.cpf(mascararCpf(pessoa.cpf || ''));
            self.form.telefone(mascararTelefone(pessoa.telefone || ''));
            self.form.cep(mascararCep(pessoa.cep || ''));
            self.form.logradouro(pessoa.logradouro || '');
            self.form.numero(pessoa.numero || '');
            self.form.complemento(pessoa.complemento || '');
            self.form.bairro(pessoa.bairro || '');
            self.form.cidade(pessoa.cidade || '');
            self.form.uf(pessoa.uf || '');
            self.form.observacoes(pessoa.observacoes || '');

            // Limpar erros e touched
            Object.keys(self.erros).forEach(function (k) { self.erros[k](''); });
            Object.keys(self.touched).forEach(function (k) { self.touched[k](false); });

            // Salvar estado original
            self._original = {
                nome: pessoa.nome, email: pessoa.email,
                dataNascimento: pessoa.dataNascimento ? pessoa.dataNascimento.substring(0, 10) : '',
                cpf: mascararCpf(pessoa.cpf || ''), telefone: mascararTelefone(pessoa.telefone || '')
            };

            // Auto-expandir endereço se o registro tiver dados de endereço
            self.enderecoExpandido(!!(pessoa.cep || pessoa.logradouro || pessoa.cidade));

            // Destacar linha na tabela
            self.idEditando(pessoa.id);

            self.exibirFormulario(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(function () {
                var el = document.querySelector('[data-focus]');
                if (el) el.focus();
            }, 250);
        };

        self.salvar = function () {
            if (!self.validarForm()) return;
            var id = self.form.id();
            var payload = {
                id: id || 0,
                nome: self.form.nome(),            email: self.form.email(),
                dataNascimento: self.form.dataNascimento(),
                cpf: self.form.cpf() || null,      telefone: self.form.telefone() || null,
                cep: self.form.cep() || null,      logradouro: self.form.logradouro() || null,
                numero: self.form.numero() || null, complemento: self.form.complemento() || null,
                bairro: self.form.bairro() || null, cidade: self.form.cidade() || null,
                uf: self.form.uf() || null,         observacoes: self.form.observacoes() || null
            };
            self.salvando(true);
            fetch(id ? '/api/pessoas/' + id : '/api/pessoas', {
                method: id ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
            .then(function (r) {
                if (!r.ok) return r.json().then(function (e) { throw e; });
                return r.json().catch(function () { return {}; });
            })
            .then(function (data) {
                var flashId = id || (data && data.id ? data.id : null);
                self.salvoRecente(true);
                toast(id ? 'Pessoa atualizada com sucesso!' : 'Pessoa cadastrada com sucesso!', 'success');
                // Breve delay para o usuário ver "Salvo ✓" no botão antes de fechar
                setTimeout(function () {
                    self.salvoRecente(false);
                    self.exibirFormulario(false);
                    self.limparForm();
                    self.carregar();
                    // Flash na linha recém-salva após a lista recarregar
                    if (flashId) {
                        setTimeout(function () {
                            self.idUltimoSalvo(flashId);
                            setTimeout(function () { self.idUltimoSalvo(null); }, 2200);
                        }, 300);
                    }
                }, 700);
            })
            .catch(function (e) {
                tratarErroServidor(e && e.erro ? e.erro : 'Erro ao salvar. Tente novamente.');
            })
            .finally(function () { self.salvando(false); });
        };

        self.excluir = function (pessoa) {
            confirmar('Deseja excluir "' + pessoa.nome + '"?').then(function (ok) {
                if (!ok) return;
                // Animação de saída na linha antes de chamar a API
                self.idExcluindo(pessoa.id);
                setTimeout(function () {
                    fetch('/api/pessoas/' + pessoa.id, { method: 'DELETE' })
                        .then(function (r) { if (!r.ok) throw new Error(); })
                        .then(function () {
                            self.idExcluindo(null);
                            self.carregar();
                            toast('Pessoa excluída.', 'warning', {
                                label: 'Desfazer',
                                callback: function () {
                                    fetch('/api/pessoas/' + pessoa.id + '/restaurar', { method: 'POST' })
                                        .then(function (r) { if (!r.ok) throw new Error(); })
                                        .then(function () {
                                            toast('Exclusão desfeita!', 'success');
                                            self.carregar();
                                        })
                                        .catch(function () { toast('Não foi possível desfazer.', 'danger'); });
                                }
                            });
                        })
                        .catch(function () {
                            self.idExcluindo(null);
                            toast('Erro ao excluir. Tente novamente.', 'danger');
                        });
                }, 380);
            });
        };

        self.cancelar = function () {
            if (!self.formSujo()) {
                self._fecharFormulario();
                return;
            }
            confirmar('Há alterações não salvas. Deseja descartar?').then(function (ok) {
                if (ok) self._fecharFormulario();
            });
        };

        self._fecharFormulario = function () {
            self.exibirFormulario(false);
            self.limparForm();
        };

        self.limparForm = function () {
            Object.keys(self.form).forEach(function (k) {
                self.form[k](null === self.form[k]() ? null : '');
            });
            self.form.id(null);
            Object.keys(self.erros).forEach(function (k) { self.erros[k](''); });
            Object.keys(self.touched).forEach(function (k) { self.touched[k](false); });
            self.idEditando(null);
            self.enderecoExpandido(false);
            self._original = {};
        };

        // ── Busca de CEP ─────────────────────────────────────────────────────
        self.buscarCep = function () {
            var cep = (self.form.cep() || '').replace(/\D/g, '');
            if (cep.length !== 8) { toast('Digite um CEP com 8 dígitos.', 'warning'); return; }
            self.buscandoCep(true);
            fetch('https://viacep.com.br/ws/' + cep + '/json/')
                .then(function (r) { return r.json(); })
                .then(function (d) {
                    if (d.erro) { toast('CEP não encontrado.', 'warning'); return; }
                    self.form.logradouro(d.logradouro || '');
                    self.form.bairro(d.bairro || '');
                    self.form.cidade(d.localidade || '');
                    self.form.uf(d.uf || '');
                    // Auto-expandir a seção de endereço
                    self.enderecoExpandido(true);
                    toast('Endereço preenchido!', 'success');
                })
                .catch(function () { toast('Erro ao consultar o CEP.', 'danger'); })
                .finally(function () { self.buscandoCep(false); });
        };

        // ── Modal de detalhes ────────────────────────────────────────────────
        self.verDetalhes = function (pessoa) {
            self.pessoaSelecionada(pessoa);
            new bootstrap.Modal(document.getElementById('modalDetalhes')).show();
        };

        self.editarDaModal = function () {
            var inst = bootstrap.Modal.getInstance(document.getElementById('modalDetalhes'));
            if (inst) inst.hide();
            self.editar(self.pessoaSelecionada());
        };

        self.excluirDaModal = function () {
            var inst = bootstrap.Modal.getInstance(document.getElementById('modalDetalhes'));
            var pessoa = self.pessoaSelecionada();
            if (inst) {
                inst.hide();
                setTimeout(function () { self.excluir(pessoa); }, 200);
            } else {
                self.excluir(pessoa);
            }
        };

        self.carregar();
    }

    ko.applyBindings(new PessoasViewModel(), document.getElementById('app'));
}());
